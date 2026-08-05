package talflix.escapemap.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import talflix.escapemap.domain.EscapeMap;

import java.util.Optional;

@Repository
public interface EscapeMapRepository extends JpaRepository<EscapeMap, Long> {

    Optional<EscapeMap> findByCode(String code);

}
