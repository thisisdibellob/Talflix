package talflix.activity.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.context.ApplicationEventPublisher;
import talflix.activity.domain.MapActivityChangedEvent;
import talflix.activity.domain.MapDismiss;
import talflix.activity.domain.MapDownload;
import talflix.activity.domain.MapLike;
import talflix.activity.domain.MapView;
import talflix.activity.domain.MapZzim;
import talflix.activity.repository.MapDismissRepository;
import talflix.activity.repository.MapDownloadRepository;
import talflix.activity.repository.MapLikeRepository;
import talflix.activity.repository.MapViewRepository;
import talflix.activity.repository.MapZzimRepository;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.util.HashSet;
import java.util.Set;
import java.util.UUID;

/**
 * Records timestamped member activity on maps.
 * Must run inside the caller's transaction so the record commits or rolls back
 * together with the member/map state change.
 */
@Service
@RequiredArgsConstructor
@Transactional(propagation = Propagation.MANDATORY)
public class MapActivityService {

    /** Repeated views of the same map within this window are recorded once. */
    static final Duration VIEW_DEDUP_WINDOW = Duration.ofMinutes(30);

    private static final ZoneId DOWNLOAD_ZONE = ZoneId.of("Asia/Seoul");

    private final MapLikeRepository mapLikeRepository;
    private final MapZzimRepository mapZzimRepository;
    private final MapDownloadRepository mapDownloadRepository;
    private final MapViewRepository mapViewRepository;
    private final MapDismissRepository mapDismissRepository;
    private final ApplicationEventPublisher eventPublisher;

    public void recordLike(UUID memberUuid, Long mapId) {
        if (!mapLikeRepository.existsByMemberUuidAndMapId(memberUuid, mapId)) {
            mapLikeRepository.save(MapLike.create(memberUuid, mapId, now()));
            publishChanged(memberUuid);
        }
    }

    public void removeLike(UUID memberUuid, Long mapId) {
        if (mapLikeRepository.deleteByMemberUuidAndMapId(memberUuid, mapId) > 0) {
            publishChanged(memberUuid);
        }
    }

    public void recordZzim(UUID memberUuid, Long mapId) {
        if (!mapZzimRepository.existsByMemberUuidAndMapId(memberUuid, mapId)) {
            mapZzimRepository.save(MapZzim.create(memberUuid, mapId, now()));
            publishChanged(memberUuid);
        }
    }

    public void removeZzim(UUID memberUuid, Long mapId) {
        if (mapZzimRepository.deleteByMemberUuidAndMapId(memberUuid, mapId) > 0) {
            publishChanged(memberUuid);
        }
    }

    /**
     * 같은 회원의 같은 맵 다운로드는 하루에 한 번만 기록한다.
     * 동시 요청이 중복 기록되지 않도록 호출한 쪽에서 회원 행을 잠가야 한다.
     */
    public void recordDownload(UUID memberUuid, Long mapId) {
        Instant now = now();
        Instant startOfDay = now.atZone(DOWNLOAD_ZONE).toLocalDate().atStartOfDay(DOWNLOAD_ZONE).toInstant();
        boolean downloadedToday = mapDownloadRepository.existsByMemberUuidAndMapIdAndCreatedAtGreaterThanEqual(
                memberUuid,
                mapId,
                startOfDay
        );

        if (!downloadedToday) {
            mapDownloadRepository.save(MapDownload.create(memberUuid, mapId, now));
            publishChanged(memberUuid);
        }
    }

    /** 맵의 누적 다운로드 수. 같은 회원이 같은 맵을 하루에 여러 번 받아도 한 번으로 센다. */
    @Transactional(readOnly = true)
    public long countDownloads(Long mapId) {
        return mapDownloadRepository.countByMapId(mapId);
    }

    public void recordView(UUID memberUuid, Long mapId) {
        Instant now = now();
        boolean viewedRecently = mapViewRepository.existsByMemberUuidAndMapIdAndCreatedAtAfter(
                memberUuid,
                mapId,
                now.minus(VIEW_DEDUP_WINDOW)
        );

        if (!viewedRecently) {
            mapViewRepository.save(MapView.create(memberUuid, mapId, now));
        }
    }

    /**
     * 맵을 "관심없음"으로 표시한다. 이미 표시된 맵이면 아무것도 하지 않는다.
     */
    public void recordDismiss(UUID memberUuid, Long mapId) {
        if (!mapDismissRepository.existsByMemberUuidAndMapId(memberUuid, mapId)) {
            mapDismissRepository.save(MapDismiss.create(memberUuid, mapId, now()));
            publishChanged(memberUuid);
        }
    }

    /** "관심없음" 표시를 취소한다. 표시된 적이 없으면 아무것도 하지 않는다. */
    public void removeDismiss(UUID memberUuid, Long mapId) {
        if (mapDismissRepository.deleteByMemberUuidAndMapId(memberUuid, mapId) > 0) {
            publishChanged(memberUuid);
        }
    }

    /**
     * 회원이 "관심없음"으로 표시한 맵 id 목록. 추천 후보에서 제외할 때 사용한다.
     * 조회 전용이라 호출한 쪽에 트랜잭션이 없어도 동작한다.
     */
    @Transactional(readOnly = true)
    public Set<Long> findDismissedMapIds(UUID memberUuid) {
        return new HashSet<>(mapDismissRepository.findMapIdsByMemberUuid(memberUuid));
    }

    private void publishChanged(UUID memberUuid) {
        eventPublisher.publishEvent(new MapActivityChangedEvent(memberUuid));
    }

    private Instant now() {
        return Instant.now();
    }
}
