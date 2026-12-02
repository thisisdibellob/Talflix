package talflix.escapemap.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Page;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

@Repository
public interface EscapeMapRepository extends JpaRepository<EscapeMap, Long>, JpaSpecificationExecutor<EscapeMap> {

    List<EscapeMap> findByQuality(Quality quality);

    List<EscapeMap> findByDifficulty(Difficulty difficulty);

    List<EscapeMap> findByPlaytime(Playtime playtime);

    Optional<EscapeMap> findByCode(String code);

    Optional<EscapeMap> findByUuid(UUID uuid);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select escapeMap from EscapeMap escapeMap where escapeMap.uuid = :uuid")
    Optional<EscapeMap> findByUuidForUpdate(@Param("uuid") UUID uuid);

    @Override
    @EntityGraph(attributePaths = "genres")
    List<EscapeMap> findAll();

    @Query("""
            select escapeMap.code
            from EscapeMap escapeMap
            where escapeMap.code in :codes
            """)
    Set<String> findExistingCodes(@Param("codes") Collection<String> codes);

    @EntityGraph(attributePaths = "genres")
    List<EscapeMap> findAllByCodeIn(Collection<String> codes);

    @EntityGraph(attributePaths = "genres")
    List<EscapeMap> findAllByUuidIn(Collection<UUID> uuids);

    @Query("""
            select escapeMap
            from EscapeMap escapeMap
            order by
                case when escapeMap.releaseDate is null then 1 else 0 end,
                escapeMap.releaseDate desc,
                escapeMap.code asc
            """)
    List<EscapeMap> findRecentMaps(Pageable pageable);

    List<EscapeMap> findByCodeStartingWith(String codePrefix);

    @Query("""
            select escapeMap
            from EscapeMap escapeMap
            where escapeMap.creator = :creator
            order by
                case when escapeMap.releaseDate is null then 1 else 0 end,
                escapeMap.releaseDate desc,
                escapeMap.code asc
            """)
    List<EscapeMap> findByCreator(@Param("creator") String creator);

    @Query(
            value = """
                    select escapeMap
                    from EscapeMap escapeMap
                    where locate(:name, escapeMap.normalizedTitle) > 0
                    order by
                        case
                            when escapeMap.normalizedTitle = :name then 0
                            else 1
                        end,
                        length(escapeMap.title),
                        escapeMap.title,
                        escapeMap.id
                    """,
            countQuery = """
                    select count(escapeMap)
                    from EscapeMap escapeMap
                    where locate(:name, escapeMap.normalizedTitle) > 0
                    """
    )
    Page<EscapeMap> searchByMapName(@Param("name") String name, Pageable pageable);

    @Query(
            value = """
                    select distinct escapeMap.creator
                    from EscapeMap escapeMap
                    where locate(:name, escapeMap.normalizedCreator) > 0
                    order by escapeMap.creator
                    """,
            countQuery = """
                    select count(distinct escapeMap.creator)
                    from EscapeMap escapeMap
                    where locate(:name, escapeMap.normalizedCreator) > 0
                    """
    )
    Page<String> searchDistinctCreatorNames(@Param("name") String name, Pageable pageable);

}
