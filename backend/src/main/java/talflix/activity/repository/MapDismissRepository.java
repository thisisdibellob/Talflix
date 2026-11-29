package talflix.activity.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.activity.domain.MapDismiss;

import java.util.List;
import java.util.UUID;

public interface MapDismissRepository extends JpaRepository<MapDismiss, Long> {

    boolean existsByMemberUuidAndMapId(UUID memberUuid, Long mapId);

    @Modifying
    @Query("delete from MapDismiss d where d.memberUuid = :memberUuid and d.mapId = :mapId")
    int deleteByMemberUuidAndMapId(@Param("memberUuid") UUID memberUuid, @Param("mapId") Long mapId);

    @Query("select d.mapId from MapDismiss d where d.memberUuid = :memberUuid")
    List<Long> findMapIdsByMemberUuid(@Param("memberUuid") UUID memberUuid);

    @Query("""
            select new talflix.activity.repository.MapActivityTime(d.mapId, d.createdAt)
            from MapDismiss d
            where d.memberUuid = :memberUuid
            """)
    List<MapActivityTime> findActivityTimes(@Param("memberUuid") UUID memberUuid);
}
