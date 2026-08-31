package talflix.member.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import talflix.member.domain.Grade;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import tools.jackson.databind.ObjectMapper;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.time.Duration;
import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AuthSessionCacheTest {

    @Mock
    StringRedisTemplate redisTemplate;

    @Mock
    ValueOperations<String, String> valueOperations;

    AuthSessionCache cache;
    ObjectMapper objectMapper;

    @BeforeEach
    void setUp() {
        objectMapper = JsonMapper.builder().findAndAddModules().build();
        cache = new AuthSessionCache(redisTemplate, objectMapper, true);
        lenient().when(redisTemplate.opsForValue()).thenReturn(valueOperations);
    }

    @Test
    void readsAuthenticatedSessionFromValkey() throws Exception {
        UUID memberId = UUID.randomUUID();
        CachedAuthSession session = new CachedAuthSession(
                memberId,
                "member@example.com",
                "회원",
                Grade.BASIC,
                Instant.now().plus(Duration.ofDays(30))
        );
        when(valueOperations.get("auth:session:token-hash"))
                .thenReturn(objectMapper.writeValueAsString(session));

        Optional<CachedAuthSession> result = cache.find("token-hash");

        assertEquals(Optional.of(session), result);
    }

    @Test
    void storesAuthenticatedSessionWithRemainingTtl() throws Exception {
        CachedAuthSession session = new CachedAuthSession(
                UUID.randomUUID(),
                "member@example.com",
                "회원",
                Grade.BASIC,
                Instant.now().plus(Duration.ofDays(30))
        );

        cache.put("token-hash", session);

        verify(valueOperations).set(
                eq("auth:session:token-hash"),
                eq(objectMapper.writeValueAsString(session)),
                any(Duration.class)
        );
    }

    @Test
    void cacheFailureFallsBackToMiss() {
        when(valueOperations.get("auth:session:token-hash"))
                .thenThrow(new DataAccessResourceFailureException("Valkey unavailable"));

        Optional<CachedAuthSession> result = cache.find("token-hash");

        assertTrue(result.isEmpty());
    }

    @Test
    void requiredEvictionPropagatesValkeyFailure() {
        when(redisTemplate.delete("auth:session:token-hash"))
                .thenThrow(new DataAccessResourceFailureException("Valkey unavailable"));

        assertThrows(
                AuthSessionCacheUnavailableException.class,
                () -> cache.evictRequired("token-hash")
        );
    }
}
