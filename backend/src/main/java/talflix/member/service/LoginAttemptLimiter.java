package talflix.member.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import talflix.member.domain.Member;
import talflix.member.exception.LoginRateLimitExceededException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.time.Duration;
import java.util.HexFormat;
import java.util.concurrent.TimeUnit;

@Component
@Slf4j
public class LoginAttemptLimiter {

    private static final String KEY_PREFIX = "auth:login:";

    private final StringRedisTemplate redisTemplate;
    private final boolean enabled;
    private final Duration window;
    private final int maxPerEmail;
    private final int maxPerIp;

    public LoginAttemptLimiter(
            StringRedisTemplate redisTemplate,
            @Value("${talflix.auth.login-rate-limit.enabled:true}") boolean enabled,
            @Value("${talflix.auth.login-rate-limit.window:10m}") Duration window,
            @Value("${talflix.auth.login-rate-limit.max-per-email:5}") int maxPerEmail,
            @Value("${talflix.auth.login-rate-limit.max-per-ip:30}") int maxPerIp
    ) {
        this.redisTemplate = redisTemplate;
        this.enabled = enabled;
        this.window = window;
        this.maxPerEmail = maxPerEmail;
        this.maxPerIp = maxPerIp;
        if (window.isZero() || window.isNegative() || maxPerEmail < 1 || maxPerIp < 1) {
            throw new IllegalArgumentException("로그인 횟수 제한 설정은 양수여야 합니다.");
        }
    }

    public void consume(String clientIp, String email) {
        if (!enabled) {
            return;
        }
        String resolvedClientIp = resolveClientIp(clientIp);
        try {
            try {
                checkLimit(ipKey(resolvedClientIp), maxPerIp);
            } catch (LoginRateLimitExceededException exception) {
                logBlockedAttempt("IP", resolvedClientIp, exception);
                throw exception;
            }

            try {
                checkLimit(emailKey(email), maxPerEmail);
            } catch (LoginRateLimitExceededException exception) {
                logBlockedAttempt("EMAIL", resolvedClientIp, exception);
                throw exception;
            }
        } catch (DataAccessException exception) {
            log.warn(
                    "[LOGIN RATE LIMIT] Valkey unavailable; allowing login attempt: {}",
                    exception.getMessage()
            );
        }
    }

    private void logBlockedAttempt(
            String limitType,
            String clientIp,
            LoginRateLimitExceededException exception
    ) {
        log.warn(
                "[LOGIN RATE LIMIT] Login attempt blocked: type={}, clientIp={}, retryAfterSeconds={}",
                limitType,
                clientIp,
                exception.getRetryAfterSeconds()
        );
    }

    public void clearEmailAttempts(String email) {
        if (!enabled) {
            return;
        }
        try {
            redisTemplate.delete(emailKey(email));
        } catch (DataAccessException exception) {
            log.warn("[LOGIN RATE LIMIT] Failed to clear email attempts: {}", exception.getMessage());
        }
    }

    private void checkLimit(String key, int maximum) {
        Long count = redisTemplate.opsForValue().increment(key);
        if (count == null) {
            log.warn("[LOGIN RATE LIMIT] Valkey did not return a count; allowing login attempt");
            return;
        }

        if (count == 1) {
            // 만료시간 설정
            redisTemplate.expire(key, window);
        }

        Long ttlMillis = redisTemplate.getExpire(key, TimeUnit.MILLISECONDS);
        if (ttlMillis == null) {
            log.warn("[LOGIN RATE LIMIT] Valkey did not return a TTL; allowing login attempt");
            return;
        }

        // INCR와 EXPIRE 사이에 장애가 발생해 만료 시간이 없는 키가 남은 경우 복구
        if (ttlMillis == -1) {
            redisTemplate.expire(key, window);
            ttlMillis = window.toMillis();
        } else if (ttlMillis < 0) {
            return;
        }

        if (count > maximum) {
            long retryAfterSeconds = Math.max(1, (ttlMillis + 999) / 1000);
            throw new LoginRateLimitExceededException(retryAfterSeconds);
        }
    }

    private String ipKey(String clientIp) {
        return KEY_PREFIX + "ip:" + clientIp;
    }

    private String resolveClientIp(String clientIp) {
        return clientIp == null || clientIp.isBlank() ? "unknown" : clientIp.strip();
    }

    private String emailKey(String email) {
        return KEY_PREFIX + "email:" + hash(Member.normalizeEmail(email));
    }

    private String hash(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }
}
