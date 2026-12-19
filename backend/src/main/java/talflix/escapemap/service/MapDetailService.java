package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.activity.service.MapViewDispatcher;
import talflix.escapemap.domain.type.ClientPlatform;
import talflix.escapemap.dto.CachedMapDetail;
import talflix.escapemap.dto.DetailMapInfoResponse;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.exception.EscapeMapNotFoundException;
import talflix.member.dto.MemberReactions;
import talflix.member.service.MemberReactionCache;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * 맵 상세 조회. 캐시가 있으면 DB 없이 응답한다.
 * 트랜잭션을 시작하면 캐시가 있어도 DB 커넥션을 잡으므로 {@code @Transactional}을 붙이지 않는다.
 */
@Service
@RequiredArgsConstructor
public class MapDetailService {

    private final MapDetailCache mapDetailCache;
    private final MemberReactionCache memberReactionCache;
    private final RecommendService recommendService;
    private final MapImageService mapImageService;
    private final MapViewDispatcher mapViewDispatcher;

    public DetailMapInfoResponse getMapInfo(UUID memberId, UUID mapId) {
        return getMapInfo(memberId, mapId, ClientPlatform.ANDROID);
    }

    public DetailMapInfoResponse getMapInfo(UUID memberId, UUID mapId, ClientPlatform platform) {
        CachedMapDetail map = mapDetailCache.find(mapId)
                .orElseThrow(() -> new EscapeMapNotFoundException(mapId.toString()));
        MemberReactions reactions = memberReactionCache.get(memberId);

        List<SimpleMapInfo> recommendMaps = recommendService.getRecommendMaps(map);
        List<String> imageUrls = mapImageService.createImageUrls(map.code());

        DetailMapInfoResponse response = DetailMapInfoResponse.create(
                map,
                recommendMaps,
                imageUrls,
                reactions.likes().contains(map.code()),
                reactions.favorites().contains(map.code()),
                map.licence().isDownloadable(platform)
        );

        // 응답을 만든 조회만 기록 (비동기로)
        mapViewDispatcher.dispatch(memberId, map.id(), Instant.now());

        return response;
    }
}
