package talflix.activity.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import talflix.activity.domain.MapDownload;
import talflix.activity.domain.MapLike;
import talflix.activity.domain.MapView;
import talflix.activity.domain.MapZzim;
import talflix.activity.repository.MapDownloadRepository;
import talflix.activity.repository.MapLikeRepository;
import talflix.activity.repository.MapViewRepository;
import talflix.activity.repository.MapZzimRepository;

import java.time.Duration;
import java.time.Instant;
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

    private final MapLikeRepository mapLikeRepository;
    private final MapZzimRepository mapZzimRepository;
    private final MapDownloadRepository mapDownloadRepository;
    private final MapViewRepository mapViewRepository;

    public void recordLike(UUID memberUuid, Long mapId) {
        if (!mapLikeRepository.existsByMemberUuidAndMapId(memberUuid, mapId)) {
            mapLikeRepository.save(MapLike.create(memberUuid, mapId, now()));
        }
    }

    public void removeLike(UUID memberUuid, Long mapId) {
        mapLikeRepository.deleteByMemberUuidAndMapId(memberUuid, mapId);
    }

    public void recordZzim(UUID memberUuid, Long mapId) {
        if (!mapZzimRepository.existsByMemberUuidAndMapId(memberUuid, mapId)) {
            mapZzimRepository.save(MapZzim.create(memberUuid, mapId, now()));
        }
    }

    public void removeZzim(UUID memberUuid, Long mapId) {
        mapZzimRepository.deleteByMemberUuidAndMapId(memberUuid, mapId);
    }

    public void recordDownload(UUID memberUuid, Long mapId) {
        mapDownloadRepository.save(MapDownload.create(memberUuid, mapId, now()));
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

    private Instant now() {
        return Instant.now();
    }
}
