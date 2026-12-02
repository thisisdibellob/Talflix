package talflix.activity.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.activity.domain.MapDismiss;

import java.util.List;
import java.util.UUID;

public interface MapDismissRepository extends JpaRepository<MapDismiss, Long> {

    boolean existsByMemberIdAndMapId(UUID memberId, Long mapId);

    @Modifying
    @Query("delete from MapDismiss d where d.memberId = :memberId and d.mapId = :mapId")
    int deleteByMemberIdAndMapId(@Param("memberId") UUID memberId, @Param("mapId") Long mapId);

    @Query("select d.mapId from MapDismiss d where d.memberId = :memberId")
    List<Long> findMapIdsByMemberId(@Param("memberId") UUID memberId);

    @Query("""
            select new talflix.activity.repository.MapActivityTime(d.mapId, d.createdAt)
            from MapDismiss d
            where d.memberId = :memberId
            """)
    List<MapActivityTime> findActivityTimes(@Param("memberId") UUID memberId);
}
