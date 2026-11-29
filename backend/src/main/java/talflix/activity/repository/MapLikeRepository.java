package talflix.activity.repository;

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
}
