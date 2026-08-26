package talflix.member.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.AuthSession;

import java.time.LocalDateTime;
import java.util.Optional;

public interface AuthSessionRepository extends JpaRepository<AuthSession, Long> {
    Optional<AuthSession> findByTokenHash(String tokenHash);
    void deleteAllByMemberUuid(java.util.UUID memberUuid);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from AuthSession session where session.expiresAt <= :now")
    int deleteExpiredSessions(@Param("now") LocalDateTime now);
}
