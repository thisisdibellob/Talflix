package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import talflix.member.exception.LoginRateLimitExceededException;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertDoesNotThrow;
import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class LoginAttemptLimiterTest {

    @Mock
    StringRedisTemplate redisTemplate;

    @Mock
    ValueOperations<String, String> valueOperations;

    LoginAttemptLimiter limiter;

    @BeforeEach
    void setUp() {
        limiter = new LoginAttemptLimiter(
                redisTemplate,
                true,
                Duration.ofMinutes(10),
                5,
                30
        );
    }

    @Test
    void consumesIpAndEmailLimits() {
        prepareValueOperations();
        when(valueOperations.increment(anyString())).thenReturn(1L);
        when(redisTemplate.getExpire(anyString(), eq(TimeUnit.MILLISECONDS)))
                .thenReturn(600_000L);

        limiter.consume("127.0.0.1", "member@example.com");

        verify(valueOperations, times(2)).increment(anyString());
        verify(redisTemplate, times(2)).expire(anyString(), eq(Duration.ofMinutes(10)));
        verify(redisTemplate, times(2)).getExpire(anyString(), eq(TimeUnit.MILLISECONDS));
    }

    @Test
    void rejectsEmailLimitAndReturnsRoundedRetryAfter() {
        prepareValueOperations();
        when(valueOperations.increment(anyString())).thenReturn(1L, 6L);
        when(redisTemplate.getExpire(anyString(), eq(TimeUnit.MILLISECONDS)))
                .thenReturn(600_000L, 420_001L);

        LoginRateLimitExceededException exception = assertThrows(
                LoginRateLimitExceededException.class,
                () -> limiter.consume("127.0.0.1", "member@example.com")
        );

        assertEquals(421, exception.getRetryAfterSeconds());
    }

    @Test
    void logsClientIpWhenIpLimitIsExceeded(CapturedOutput output) {
        prepareValueOperations();
        when(valueOperations.increment(anyString())).thenReturn(31L);
        when(redisTemplate.getExpire(anyString(), eq(TimeUnit.MILLISECONDS)))
                .thenReturn(420_001L);

        assertThrows(
                LoginRateLimitExceededException.class,
                () -> limiter.consume("203.0.113.10", "member@example.com")
        );

        assertTrue(output.getAll().contains("type=IP"));
        assertTrue(output.getAll().contains("clientIp=203.0.113.10"));
        assertTrue(output.getAll().contains("retryAfterSeconds=421"));
    }

    @Test
    void clearsNormalizedHashedEmailKey() {
        ArgumentCaptor<String> keyCaptor = ArgumentCaptor.forClass(String.class);

        limiter.clearEmailAttempts(" MEMBER@EXAMPLE.COM ");

        verify(redisTemplate).delete(keyCaptor.capture());
        assertTrue(keyCaptor.getValue().startsWith("auth:login:email:"));
        assertFalse(keyCaptor.getValue().contains("member@example.com"));
    }

    @Test
    void allowsLoginWhenValkeyIsUnavailable() {
        prepareValueOperations();
        when(valueOperations.increment(anyString()))
                .thenThrow(new DataAccessResourceFailureException("Valkey unavailable"));

        assertDoesNotThrow(() -> limiter.consume("127.0.0.1", "member@example.com"));
    }

    @Test
    void disabledLimiterDoesNotUseValkey() {
        LoginAttemptLimiter disabledLimiter = new LoginAttemptLimiter(
                redisTemplate,
                false,
                Duration.ofMinutes(10),
                5,
                30
        );

        disabledLimiter.consume("127.0.0.1", "member@example.com");
        disabledLimiter.clearEmailAttempts("member@example.com");

        verifyNoInteractions(redisTemplate);
    }

    private void prepareValueOperations() {
        when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }
}
