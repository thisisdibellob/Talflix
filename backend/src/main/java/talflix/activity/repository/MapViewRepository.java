package talflix.activity.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import talflix.activity.domain.MapView;

import java.time.Instant;
import java.util.UUID;

public interface MapViewRepository extends JpaRepository<MapView, Long> {

    boolean existsByMemberIdAndMapIdAndCreatedAtAfter(UUID memberId, Long mapId, Instant after);

    @Query("""
            select new talflix.activity.repository.MapViewSummary(
                v.mapId,
                max(v.createdAt),
                count(v),
                sum(case when v.createdAt >= :recentSince then 1L else 0L end)
            )
            from MapView v
            where v.memberId = :memberId and v.createdAt >= :since
            group by v.mapId
            """)
    List<MapViewSummary> summarize(
            @Param("memberId") UUID memberId,
            @Param("since") Instant since,
            @Param("recentSince") Instant recentSince
    );
}
