package talflix.search.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import talflix.search.domain.SearchLog;

import java.util.Optional;
import java.util.UUID;

public interface SearchLogRepository extends JpaRepository<SearchLog, Long> {

    Optional<SearchLog> findFirstByMemberUuidOrderBySearchedAtDesc(UUID memberUuid);
}
