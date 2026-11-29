package talflix.activity.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import talflix.activity.domain.MapDownload;

public interface MapDownloadRepository extends JpaRepository<MapDownload, Long> {

    @Query("""
            select new talflix.activity.repository.MapActivityTime(d.mapId, max(d.createdAt))
            from MapDownload d
            where d.memberUuid = :memberUuid
            group by d.mapId
            """)
    List<MapActivityTime> findActivityTimes(@Param("memberUuid") UUID memberUuid);

    @Query("""
            select new talflix.activity.repository.MapLikeRateCount(
                d.mapId,
                count(distinct d.memberUuid),
                count(distinct l.memberUuid)
            )
            from MapDownload d
            left join MapLike l on l.memberUuid = d.memberUuid and l.mapId = d.mapId
            group by d.mapId
            """)
    List<MapLikeRateCount> countLikeRates();
}
