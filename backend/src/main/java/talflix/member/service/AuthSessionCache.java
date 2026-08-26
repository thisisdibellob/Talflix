package talflix.member.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Optional;

@Component
@Slf4j
public class AuthSessionCache {

    private static final String KEY_PREFIX = "auth:session:";

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final boolean enabled;

    public AuthSessionCache(
            StringRedisTemplate redisTemplate,
            ObjectMapper objectMapper,
            @Value("${talflix.auth.session-cache-enabled:true}") boolean enabled
    ) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
        this.enabled = enabled;
    }

    public Optional<CachedAuthSession> find(String tokenHash) {
        if (!enabled) {
            return Optional.empty();
        }
        try {
            String value = redisTemplate.opsForValue().get(key(tokenHash));
            if (value == null) {
                return Optional.empty();
            }
            return Optional.of(objectMapper.readValue(value, CachedAuthSession.class));
        } catch (JacksonException | IllegalArgumentException exception) {
            evict(tokenHash);
            return Optional.empty();
        } catch (DataAccessException exception) {
            log.warn("[AUTH CACHE] Valkey lookup failed; using database: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    public void put(String tokenHash, CachedAuthSession session) {
        if (!enabled) {
            return;
        }
        Duration ttl = Duration.between(LocalDateTime.now(), session.expiresAt());
        if (ttl.isNegative() || ttl.isZero()) {
            return;
        }
        try {
            redisTemplate.opsForValue().set(key(tokenHash), objectMapper.writeValueAsString(session), ttl);
        } catch (JacksonException | DataAccessException exception) {
            log.warn("[AUTH CACHE] Valkey write failed; continuing with database: {}", exception.getMessage());
        }
    }

    public void evict(String tokenHash) {
        if (!enabled) {
            return;
        }
        try {
            redisTemplate.delete(key(tokenHash));
        } catch (DataAccessException exception) {
            log.warn("[AUTH CACHE] Valkey eviction failed: {}", exception.getMessage());
        }
    }

    public void evictRequired(String tokenHash) {
        if (!enabled) {
            return;
        }
        try {
            redisTemplate.delete(key(tokenHash));
        } catch (DataAccessException exception) {
            log.error("[AUTH CACHE] Required Valkey eviction failed", exception);
            throw new AuthSessionCacheUnavailableException(exception);
        }
    }

    public void evictAllRequired(Collection<String> tokenHashes) {
        if (!enabled || tokenHashes.isEmpty()) {
            return;
        }
        try {
            redisTemplate.delete(tokenHashes.stream().map(this::key).toList());
        } catch (DataAccessException exception) {
            log.error("[AUTH CACHE] Required Valkey bulk eviction failed", exception);
            throw new AuthSessionCacheUnavailableException(exception);
        }
    }

    private String key(String tokenHash) {
        return KEY_PREFIX + tokenHash;
    }
}
