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

    boolean existsByMemberIdAndMapId(UUID memberId, Long mapId);

    @Modifying
    @Query("delete from MapLike l where l.memberId = :memberId and l.mapId = :mapId")
    int deleteByMemberIdAndMapId(@Param("memberId") UUID memberId, @Param("mapId") Long mapId);

    @Query("""
            select new talflix.activity.repository.MapActivityTime(l.mapId, l.createdAt)
            from MapLike l
            where l.memberId = :memberId
            """)
    List<MapActivityTime> findActivityTimes(@Param("memberId") UUID memberId);

    /** {@code since} 이후 맵별로 좋아요를 누른 회원 수. */
    @Query("""
            select new talflix.activity.repository.MapActivityCount(l.mapId, count(distinct l.memberId))
            from MapLike l
            where l.createdAt >= :since
            group by l.mapId
            """)
    List<MapActivityCount> countMembersByMapSince(@Param("since") Instant since);
}
