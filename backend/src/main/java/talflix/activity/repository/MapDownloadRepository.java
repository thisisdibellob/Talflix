package talflix.activity.repository;

import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.time.Instant;
import java.util.List;
import java.util.UUID;
import org.springframework.data.jpa.repository.JpaRepository;
import talflix.activity.domain.MapDownload;

public interface MapDownloadRepository extends JpaRepository<MapDownload, Long> {

    boolean existsByMemberUuidAndMapIdAndCreatedAtGreaterThanEqual(UUID memberUuid, Long mapId, Instant since);

    /** 탈퇴한 회원의 기록도 포함한 누적 다운로드 수. */
    long countByMapId(Long mapId);

    /** 탈퇴한 회원의 기록도 포함한 맵별 누적 다운로드 수. */
    @Query("""
            select new talflix.activity.repository.MapActivityCount(d.mapId, count(d))
            from MapDownload d
            group by d.mapId
            """)
    List<MapActivityCount> countTotalsByMap();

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

    /** {@code since} 이후 맵별로 다운로드한 회원 수. 탈퇴한 회원은 세지 않는다. */
    @Query("""
            select new talflix.activity.repository.MapActivityCount(d.mapId, count(distinct d.memberUuid))
            from MapDownload d
            where d.createdAt >= :since and d.memberUuid is not null
            group by d.mapId
            """)
    List<MapActivityCount> countMembersByMapSince(@Param("since") Instant since);
}
