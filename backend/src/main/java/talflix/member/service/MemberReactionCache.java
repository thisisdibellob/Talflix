package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.stereotype.Component;
import talflix.member.dto.MemberReactions;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.time.Duration;
import java.util.Arrays;
import java.util.Optional;
import java.util.UUID;

/**
 * 회원별 좋아요·찜 목록을 Redis에 보관한다. Redis 장애 시에는 DB에서 읽는다.
 *
 * <p>같은 회원의 "DB 읽기 → Redis 저장"은 한 번에 하나씩만 실행해서, 먼저 읽은 오래된 값이
 * 나중 값을 덮어쓰지 않게 한다. 서버가 한 대라는 전제이다.
 *
 * <p>잠금을 쥔 채 DB 커넥션을 얻으므로, 반드시 트랜잭션 밖에서 호출해야 한다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MemberReactionCache {

    private static final String KEY_PREFIX = "member:reaction:v1:";
    private static final Duration TTL = Duration.ofDays(30);
    private static final int LOCK_COUNT = 64;

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;
    private final MemberReactionReader memberReactionReader;

    private final Object[] locks = createLocks();

    public MemberReactions get(UUID memberId) {
        return find(memberId).orElseGet(() -> refresh(memberId));
    }

    /** DB에서 다시 읽어 저장한다. 커밋이 끝난 뒤에 호출해야 한다. */
    public MemberReactions refresh(UUID memberId) {
        synchronized (lockOf(memberId)) {
            try {
                MemberReactions reactions = memberReactionReader.read(memberId);
                save(memberId, reactions);
                return reactions;
            } catch (RuntimeException exception) {
                // 낡은 값이 남아 방금 누른 좋아요가 풀려 보이지 않게 한다.
                evict(memberId);
                throw exception;
            }
        }
    }

    public void evict(UUID memberId) {
        try {
            redisTemplate.delete(key(memberId));
        } catch (DataAccessException exception) {
            log.warn("[MEMBER REACTION CACHE] Evict failed: {}", exception.getMessage());
        }
    }

    private Optional<MemberReactions> find(UUID memberId) {
        try {
            String value = redisTemplate.opsForValue().get(key(memberId));
            return value == null
                    ? Optional.empty()
                    : Optional.of(objectMapper.readValue(value, MemberReactions.class));
        } catch (JacksonException | DataAccessException exception) {
            log.warn("[MEMBER REACTION CACHE] Read failed; using database: {}", exception.getMessage());
            return Optional.empty();
        }
    }

    private void save(UUID memberId, MemberReactions reactions) {
        try {
            redisTemplate.opsForValue().set(key(memberId), objectMapper.writeValueAsString(reactions), TTL);
        } catch (JacksonException | DataAccessException exception) {
            log.warn("[MEMBER REACTION CACHE] Write failed: {}", exception.getMessage());
            evict(memberId);
        }
    }

    private Object lockOf(UUID memberId) {
        return locks[Math.floorMod(memberId.hashCode(), LOCK_COUNT)];
    }

    private static Object[] createLocks() {
        Object[] locks = new Object[LOCK_COUNT];
        Arrays.setAll(locks, index -> new Object());
        return locks;
    }

    private String key(UUID memberId) {
        return KEY_PREFIX + memberId;
    }
}
