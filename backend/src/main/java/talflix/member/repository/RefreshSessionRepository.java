package talflix.member.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.RefreshSession;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface RefreshSessionRepository extends JpaRepository<RefreshSession, Long> {

    @Query("select session.family.id from RefreshSession session where session.tokenHash = :tokenHash")
    Optional<String> findFamilyIdByTokenHash(@Param("tokenHash") String tokenHash);

    Optional<RefreshSession> findByTokenHashAndFamilyId(String tokenHash, String familyId);

    List<RefreshSession> findAllByFamilyId(String familyId);

    void deleteAllByMemberUuid(UUID memberUuid);
}
