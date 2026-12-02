package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.stereotype.Component;
import talflix.member.dto.MemberResponse;
import talflix.member.exception.AuthSessionCacheUnavailableException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.ObjectMapper;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

/**
 * 로그인 세션의 원본을 Redis에 보관한다. 로그인 하나가 family 하나이며, family를 지우면
 * 그 로그인의 액세스·리프레시 토큰이 모두 무효가 된다.
 *
 * <ul>
 *   <li>{@code auth:family:{familyId}}: 회원 정보, 최신 리프레시·액세스 토큰 해시</li>
 *   <li>{@code auth:refresh:{해시}}: familyId. 사용한 토큰도 만료될 때까지 남겨 재사용을 감지한다.</li>
 *   <li>{@code auth:access:{해시}}: familyId</li>
 *   <li>{@code auth:member:{memberId}}: 회원의 familyId 목록</li>
 * </ul>
 *
 * <p>스크립트가 실행 중에 다른 키의 이름을 만들어 쓰므로 클러스터 모드에서는 동작하지 않는다.
 * Redis 장애는 로그아웃(401)이 아닌 503으로 알려서, 앱이 저장한 토큰을 지우지 않게 한다.
 */
@Component
@Slf4j
@RequiredArgsConstructor
public class AuthSessionStore {

    private static final String FAMILY_PREFIX = "auth:family:";
    private static final String REFRESH_PREFIX = "auth:refresh:";
    private static final String ACCESS_PREFIX = "auth:access:";
    private static final String MEMBER_PREFIX = "auth:member:";

    private static final String REFRESH_TTL = String.valueOf(AuthTokenSupport.REFRESH_TOKEN_TTL.toMillis());
    private static final String ACCESS_TTL = String.valueOf(AuthTokenSupport.ACCESS_TOKEN_TTL.toMillis());

    private static final RedisScript<String> ISSUE = script("issue", String.class);
    @SuppressWarnings("rawtypes")
    private static final RedisScript<List> ROTATE = script("rotate", List.class);
    private static final RedisScript<String> FIND_MEMBER = script("find-member", String.class);
    private static final RedisScript<Long> REVOKE_FAMILY = script("revoke-family", Long.class);
    private static final RedisScript<Long> REVOKE_ALL = script("revoke-all", Long.class);
    private static final RedisScript<String> UPDATE_MEMBER = script("update-member", String.class);

    private final StringRedisTemplate redisTemplate;
    private final ObjectMapper objectMapper;

    public enum RotationStatus {
        /** 새 토큰으로 교체했다. */
        OK,
        /** 이미 사용한 토큰이라 로그인 전체를 폐기했다. */
        REUSE,
        /** 폐기되었거나 읽을 수 없는 로그인이다. */
        INVALID,
        /** Redis에 없는 토큰이다. */
        UNKNOWN
    }

    /** {@code member}는 OK, {@code familyId}는 REUSE일 때만 있다. */
    public record Rotation(RotationStatus status, MemberResponse member, String familyId) {
    }

    public void issue(String familyId, MemberResponse member, AuthTokens tokens) {
        execute(
                ISSUE,
                List.of(
                        FAMILY_PREFIX + familyId,
                        MEMBER_PREFIX + member.id(),
                        REFRESH_PREFIX + tokens.refreshTokenHash(),
                        ACCESS_PREFIX + tokens.accessTokenHash()
                ),
                familyId,
                member.id().toString(),
                objectMapper.writeValueAsString(member),
                tokens.refreshTokenHash(),
                tokens.accessTokenHash(),
                REFRESH_TTL,
                ACCESS_TTL,
                FAMILY_PREFIX
        );
    }

    public Rotation rotate(String refreshTokenHash, AuthTokens tokens) {
        List<?> result = execute(
                ROTATE,
                List.of(
                        REFRESH_PREFIX + refreshTokenHash,
                        REFRESH_PREFIX + tokens.refreshTokenHash(),
                        ACCESS_PREFIX + tokens.accessTokenHash()
                ),
                refreshTokenHash,
                tokens.refreshTokenHash(),
                tokens.accessTokenHash(),
                REFRESH_TTL,
                ACCESS_TTL,
                FAMILY_PREFIX,
                MEMBER_PREFIX,
                ACCESS_PREFIX
        );

        RotationStatus status = RotationStatus.valueOf((String) result.get(0));
        return switch (status) {
            case OK -> parse((String) result.get(1))
                    .map(member -> new Rotation(RotationStatus.OK, member, null))
                    .orElseGet(() -> new Rotation(RotationStatus.INVALID, null, null));
            case REUSE -> new Rotation(status, null, (String) result.get(1));
            case INVALID, UNKNOWN -> new Rotation(status, null, null);
        };
    }

    /** 유효한 액세스 토큰의 회원 정보를 찾는다. */
    public Optional<MemberResponse> findMember(String accessTokenHash) {
        String member = execute(
                FIND_MEMBER,
                List.of(ACCESS_PREFIX + accessTokenHash),
                accessTokenHash,
                FAMILY_PREFIX
        );
        return member == null ? Optional.empty() : parse(member);
    }

    /** 리프레시 토큰이 속한 로그인을 폐기한다. Redis에 없는 토큰이면 아무것도 하지 않는다. */
    public void revokeByRefreshToken(String refreshTokenHash) {
        String familyId;
        try {
            familyId = redisTemplate.opsForValue().get(REFRESH_PREFIX + refreshTokenHash);
        } catch (DataAccessException exception) {
            throw unavailable(exception);
        }
        if (familyId != null) {
            revokeFamily(familyId);
        }
    }

    public void revokeFamily(String familyId) {
        execute(REVOKE_FAMILY, List.of(FAMILY_PREFIX + familyId), familyId, MEMBER_PREFIX, ACCESS_PREFIX);
    }

    public void revokeAll(UUID memberId) {
        execute(REVOKE_ALL, List.of(MEMBER_PREFIX + memberId), FAMILY_PREFIX, ACCESS_PREFIX);
    }

    /** 로그인에 저장된 회원 정보를 최신 값으로 바꾼다. */
    public void updateMember(MemberResponse member) {
        execute(
                UPDATE_MEMBER,
                List.of(MEMBER_PREFIX + member.id()),
                objectMapper.writeValueAsString(member),
                FAMILY_PREFIX
        );
    }

    private Optional<MemberResponse> parse(String member) {
        try {
            return Optional.of(objectMapper.readValue(member, MemberResponse.class));
        } catch (JacksonException exception) {
            log.warn("[AUTH SESSION] Stored member is unreadable: {}", exception.getClass().getSimpleName());
            return Optional.empty();
        }
    }

    private <T> T execute(RedisScript<T> script, List<String> keys, Object... args) {
        try {
            return redisTemplate.execute(script, keys, args);
        } catch (DataAccessException exception) {
            throw unavailable(exception);
        }
    }

    private AuthSessionCacheUnavailableException unavailable(DataAccessException exception) {
        log.error("[AUTH SESSION] Redis is unavailable", exception);
        return new AuthSessionCacheUnavailableException(exception);
    }

    private static <T> RedisScript<T> script(String name, Class<T> resultType) {
        DefaultRedisScript<T> script = new DefaultRedisScript<>();
        script.setLocation(new ClassPathResource("redis/auth/" + name + ".lua"));
        script.setResultType(resultType);
        return script;
    }
}
