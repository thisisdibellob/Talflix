package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Component;
import talflix.member.service.MemberReactionCache;

import java.util.UUID;

/**
 * 변경이 커밋된 뒤 캐시를 DB 값으로 다시 채운다. 지우기만 하면 다음 조회가 잠든 DB를 기다릴 수 있다.
 *
 * <p>트랜잭션 안(커밋 후 이벤트 포함)에서는 커넥션을 쥔 채 하나를 더 요구해 풀이 고갈될 수 있으므로,
 * 서비스의 트랜잭션이 완전히 끝난 뒤에 호출해야 한다. 실패해도 이미 끝난 요청은 성공으로 응답한다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MapCacheRefresher {

    private final MapDetailCache mapDetailCache;
    private final MemberReactionCache memberReactionCache;

    public void refreshReaction(UUID memberId, UUID mapId) {
        refreshMap(mapId);
        refreshMember(memberId);
    }

    public void refreshMap(UUID mapId) {
        try {
            mapDetailCache.refresh(mapId);
        } catch (RuntimeException exception) {
            log.warn("[MAP DETAIL CACHE] Refresh failed: mapId={}", mapId, exception);
        }
    }

    public void refreshMember(UUID memberId) {
        try {
            memberReactionCache.refresh(memberId);
        } catch (RuntimeException exception) {
            log.warn("[MEMBER REACTION CACHE] Refresh failed", exception);
        }
    }
}
