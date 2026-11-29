package talflix.search.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import talflix.escapemap.domain.type.Genre;
import talflix.search.domain.SearchGenreLog;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface SearchGenreLogRepository extends JpaRepository<SearchGenreLog, Long> {

    boolean existsByMemberUuidAndGenreAndSearchedAtAfter(UUID memberUuid, Genre genre, Instant after);

    List<SearchGenreLog> findTop50ByMemberUuidAndSearchedAtAfterOrderBySearchedAtDesc(UUID memberUuid, Instant after);
}
