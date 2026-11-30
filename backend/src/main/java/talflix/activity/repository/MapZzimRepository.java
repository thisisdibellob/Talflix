package talflix.activity.repository;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.activity.domain.MapZzim;

import java.util.UUID;

public interface MapZzimRepository extends JpaRepository<MapZzim, Long> {

    boolean existsByMemberIdAndMapId(UUID memberId, Long mapId);

    @Modifying
    @Query("delete from MapZzim z where z.memberId = :memberId and z.mapId = :mapId")
    int deleteByMemberIdAndMapId(@Param("memberId") UUID memberId, @Param("mapId") Long mapId);

    @Query("""
            select new talflix.activity.repository.MapActivityTime(z.mapId, z.createdAt)
            from MapZzim z
            where z.memberId = :memberId
            """)
    List<MapActivityTime> findActivityTimes(@Param("memberId") UUID memberId);
}
