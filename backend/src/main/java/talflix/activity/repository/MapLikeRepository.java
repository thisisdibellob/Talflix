package talflix.activity.repository;

import java.time.Instant;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.activity.domain.MapLike;

import java.util.UUID;

public interface MapLikeRepository extends JpaRepository<MapLike, Long> {

    boolean existsByMemberUuidAndMapId(UUID memberUuid, Long mapId);

    @Modifying
    @Query("delete from MapLike l where l.memberUuid = :memberUuid and l.mapId = :mapId")
    int deleteByMemberUuidAndMapId(@Param("memberUuid") UUID memberUuid, @Param("mapId") Long mapId);

    @Query("""
            select new talflix.activity.repository.MapActivityTime(l.mapId, l.createdAt)
            from MapLike l
            where l.memberUuid = :memberUuid
            """)
    List<MapActivityTime> findActivityTimes(@Param("memberUuid") UUID memberUuid);

    /** {@code since} 이후 맵별로 좋아요를 누른 회원 수. */
    @Query("""
            select new talflix.activity.repository.MapActivityCount(l.mapId, count(distinct l.memberUuid))
            from MapLike l
            where l.createdAt >= :since
            group by l.mapId
            """)
    List<MapActivityCount> countMembersByMapSince(@Param("since") Instant since);
}
