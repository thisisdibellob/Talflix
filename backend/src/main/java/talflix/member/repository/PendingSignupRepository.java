package talflix.member.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.PendingSignup;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface PendingSignupRepository extends JpaRepository<PendingSignup, UUID> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select signup from PendingSignup signup where signup.email = :email")
    Optional<PendingSignup> findByEmailForUpdate(@Param("email") String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select signup from PendingSignup signup where signup.tokenHash = :tokenHash")
    Optional<PendingSignup> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    Optional<PendingSignup> findByEmail(String email);

    @Modifying
    @Query("delete from PendingSignup signup where signup.expiresAt <= :now")
    int deleteExpiredSignups(@Param("now") Instant now);
}
