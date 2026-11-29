package talflix.recommend.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.event.TransactionalEventListener;
import talflix.activity.domain.MapActivityChangedEvent;
import talflix.recommend.RecommendProperties;

import java.time.Duration;
import java.util.Arrays;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.stream.Collectors;

/**
 * 회원별 추천 결과(맵 id 목록)를 캐시한다. 캐시 장애는 추천 응답에 영향을 주지 않는다.
 *
 * <p>캐시 키에 회원별 버전을 넣고, 활동이 바뀌면 버전을 올린다. 키를 지우기만 하면
 * 그 전에 시작한 계산이 뒤늦게 저장되어 예전 결과가 되살아날 수 있다.
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class RecommendCacheService {

    private static final String RESULT_KEY_PREFIX = "recommend:result:v1:";
    private static final String VERSION_KEY_PREFIX = "recommend:version:v1:";
    /** 결과 캐시보다 충분히 길어야, 버전이 초기화되어도 예전 결과를 읽지 않는다. */
    private static final Duration VERSION_TTL = Duration.ofDays(1);

    private final StringRedisTemplate redisTemplate;
    private final RecommendProperties properties;

    /** 계산을 시작하기 전에 읽어서, 저장할 때 그대로 넘겨야 한다. 읽지 못하면 비어 있다. */
    public Optional<String> findResultKey(UUID memberUuid) {
        try {
            String version = redisTemplate.opsForValue().get(VERSION_KEY_PREFIX + memberUuid);
            return Optional.of(RESULT_KEY_PREFIX + memberUuid + ":" + (version == null ? "0" : version));
        } catch (DataAccessException e) {
            log.warn("RECOMMEND cache unavailable: {}", e.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    public Optional<List<Long>> find(String resultKey) {
        try {
            String value = redisTemplate.opsForValue().get(resultKey);
            if (value == null || value.isEmpty()) {
                return Optional.empty();
            }
            return Optional.of(Arrays.stream(value.split(",")).map(Long::valueOf).toList());
        } catch (DataAccessException | NumberFormatException e) {
            log.warn("RECOMMEND cache read failed: {}", e.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    public void save(String resultKey, List<Long> mapIds) {
        try {
            String value = mapIds.stream().map(String::valueOf).collect(Collectors.joining(","));
            redisTemplate.opsForValue().set(resultKey, value, properties.cacheTtl());
        } catch (DataAccessException e) {
            log.warn("RECOMMEND cache write failed: {}", e.getClass().getSimpleName());
        }
    }

    /** 커밋된 뒤에 실행해서, 커밋 전 기록으로 다시 계산한 결과가 저장되지 않게 한다. */
    @TransactionalEventListener
    public void evict(MapActivityChangedEvent event) {
        try {
            String key = VERSION_KEY_PREFIX + event.memberUuid();
            redisTemplate.opsForValue().increment(key);
            redisTemplate.expire(key, VERSION_TTL);
        } catch (DataAccessException e) {
            log.warn("RECOMMEND cache evict failed: {}", e.getClass().getSimpleName());
        }
    }
}
