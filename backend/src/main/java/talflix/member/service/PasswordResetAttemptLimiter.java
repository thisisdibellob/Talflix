package talflix.member.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import talflix.member.domain.Member;
import talflix.member.exception.PasswordResetRateLimitExceededException;

import java.time.Duration;
import java.util.concurrent.TimeUnit;

@Component
@Slf4j
public class PasswordResetAttemptLimiter {

    private static final String KEY_PREFIX = "auth:password-reset:";

    private final StringRedisTemplate redisTemplate;
    private final boolean enabled;
    private final Duration window;
    private final int maxPerEmail;
    private final int maxPerIp;

    public PasswordResetAttemptLimiter(
            StringRedisTemplate redisTemplate,
            @Value("${talflix.auth.password-reset-rate-limit.enabled:true}") boolean enabled,
            @Value("${talflix.auth.password-reset-rate-limit.window:10m}") Duration window,
            @Value("${talflix.auth.password-reset-rate-limit.max-per-email:3}") int maxPerEmail,
            @Value("${talflix.auth.password-reset-rate-limit.max-per-ip:10}") int maxPerIp
    ) {
        this.redisTemplate = redisTemplate;
        this.enabled = enabled;
        this.window = window;
        this.maxPerEmail = maxPerEmail;
        this.maxPerIp = maxPerIp;
        if (window.isZero() || window.isNegative() || maxPerEmail < 1 || maxPerIp < 1) {
            throw new IllegalArgumentException("비밀번호 재설정 횟수 제한 설정은 양수여야 합니다.");
        }
    }

    public boolean allow(String clientIp, String email) {
        if (!enabled) {
            return true;
        }
        try {
            LimitResult ipResult = increment(ipKey(clientIp));
            if (ipResult.count() > maxPerIp) {
                throw new PasswordResetRateLimitExceededException(ipResult.retryAfterSeconds());
            }

            LimitResult emailResult = increment(emailKey(email));
            return emailResult.count() <= maxPerEmail;
        } catch (PasswordResetRateLimitExceededException exception) {
            throw exception;
        } catch (DataAccessException exception) {
            log.warn(
                    "[PASSWORD RESET RATE LIMIT] Valkey unavailable; allowing request: {}",
                    exception.getMessage()
            );
            return true;
        }
    }

    private LimitResult increment(String key) {
        Long count = redisTemplate.opsForValue().increment(key);
        if (count == null) {
            return new LimitResult(0, 1);
        }
        if (count == 1) {
            redisTemplate.expire(key, window);
        }

        Long ttlMillis = redisTemplate.getExpire(key, TimeUnit.MILLISECONDS);
        if (ttlMillis == null) {
            return new LimitResult(0, 1);
        }
        if (ttlMillis == -1) {
            redisTemplate.expire(key, window);
            ttlMillis = window.toMillis();
        } else if (ttlMillis < 0) {
            return new LimitResult(0, 1);
        }

        return new LimitResult(count, Math.max(1, (ttlMillis + 999) / 1000));
    }

    private String ipKey(String clientIp) {
        String resolved = clientIp == null || clientIp.isBlank() ? "unknown" : clientIp.strip();
        return KEY_PREFIX + "ip:" + resolved;
    }

    private String emailKey(String email) {
        return KEY_PREFIX + "email:" + AuthTokenSupport.hash(Member.normalizeEmail(email));
    }

    private record LimitResult(long count, long retryAfterSeconds) {
    }
}
