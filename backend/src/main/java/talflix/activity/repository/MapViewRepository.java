package talflix.activity.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import talflix.activity.domain.MapView;

import java.time.Instant;
import java.util.UUID;

public interface MapViewRepository extends JpaRepository<MapView, Long> {

    boolean existsByMemberUuidAndMapIdAndCreatedAtAfter(UUID memberUuid, Long mapId, Instant after);
}
