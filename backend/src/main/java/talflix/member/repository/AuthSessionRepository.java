package talflix.member.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import talflix.member.domain.AuthSession;

import java.util.Optional;

public interface AuthSessionRepository extends JpaRepository<AuthSession, Long> {
    Optional<AuthSession> findByTokenHash(String tokenHash);
    void deleteAllByMemberUuid(java.util.UUID memberUuid);
}
