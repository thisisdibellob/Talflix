package talflix.member.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.AuthSession;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AuthSessionRepository extends JpaRepository<AuthSession, Long> {

    Optional<AuthSession> findByTokenHash(String tokenHash);

    void deleteAllByMemberUuid(UUID memberUuid);

    int deleteByTokenHash(String tokenHash);

    void deleteAllByFamilyId(String familyId);

    @Query("select session.tokenHash from AuthSession session where session.member.uuid = :memberUuid")
    List<String> findTokenHashesByMemberUuid(@Param("memberUuid") UUID memberUuid);

    @Query("select session.tokenHash from AuthSession session where session.family.id = :familyId")
    List<String> findTokenHashesByFamilyId(@Param("familyId") String familyId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from AuthSession session where session.expiresAt <= :now")
    int deleteExpiredSessions(@Param("now") Instant now);
}
