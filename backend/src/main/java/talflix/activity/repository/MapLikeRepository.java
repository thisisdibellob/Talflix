package talflix.activity.repository;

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
}
