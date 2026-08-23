package talflix.home.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.stereotype.Service;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;
import talflix.home.dto.HomeResponse;

import java.time.Duration;
import java.util.Optional;

@Service
@Slf4j
public class HomeMapCacheService {

    private final RedisTemplate<String, String> redisTemplate;
    private final ObjectMapper objectMapper;

    private static final String HOME_CACHE_KEY = "home:response:v1";

    public HomeMapCacheService(RedisTemplate<String, String> redisTemplate, ObjectMapper objectMapper) {
        this.redisTemplate = redisTemplate;
        this.objectMapper = objectMapper;
    }

    public Optional<HomeResponse> getHomeResponse() {
        String json = redisTemplate.opsForValue().get(HOME_CACHE_KEY);
        if (json == null || json.isBlank()) {
            log.debug("HOME cache MISS: key={}", HOME_CACHE_KEY);
            return Optional.empty();
        }
        try {
            HomeResponse response = objectMapper.readValue(json, HomeResponse.class);
            log.debug("HOME cache HIT: key={}, payloadSize={} bytes", HOME_CACHE_KEY, json.length());
            return Optional.of(response);
        } catch (JacksonException e) {
            log.warn("HOME cache INVALID: key={}, error={}", HOME_CACHE_KEY, e.getClass().getSimpleName());
            redisTemplate.delete(HOME_CACHE_KEY);
            return Optional.empty();
        }
    }

    public void saveHomeResponse(HomeResponse response) {
        try {
            String json = objectMapper.writeValueAsString(response);
            redisTemplate.opsForValue().set(HOME_CACHE_KEY, json, Duration.ofHours(24));
            log.debug("HOME cache SET: key={}, payloadSize={} bytes", HOME_CACHE_KEY, json.length());
        } catch (JacksonException ignored) {
            log.warn("HOME cache SET failed: key={}", HOME_CACHE_KEY, ignored);
            // 캐시 쓰기 실패는 홈 응답 자체에 영향을 주지 않도록 실패해도 서비스는 계속 동작
        }
    }

    public void evictHomeCache() {
        redisTemplate.delete(HOME_CACHE_KEY);
        log.debug("HOME cache EVICT: key={}", HOME_CACHE_KEY);
    }
}
