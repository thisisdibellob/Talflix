package talflix.member.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.PasswordResetToken;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface PasswordResetTokenRepository extends JpaRepository<PasswordResetToken, Long> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("""
            select token
            from PasswordResetToken token
            join fetch token.member
            where token.tokenHash = :tokenHash
            """)
    Optional<PasswordResetToken> findByTokenHashForUpdate(@Param("tokenHash") String tokenHash);

    void deleteAllByMemberUuid(UUID memberUuid);

    @Modifying
    @Query("""
            delete from PasswordResetToken token
            where token.member.uuid = :memberUuid
              and token.id <> :id
            """)
    void deleteAllByMemberUuidAndIdNot(
            @Param("memberUuid") UUID memberUuid,
            @Param("id") Long id
    );

    @Modifying
    @Query("""
            delete from PasswordResetToken token
            where token.expiresAt <= :now
               or token.usedAt <= :usedBefore
            """)
    int deleteExpiredOrUsedTokens(
            @Param("now") Instant now,
            @Param("usedBefore") Instant usedBefore
    );
}
