package talflix.member.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.RefreshSessionFamily;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

public interface RefreshSessionFamilyRepository extends JpaRepository<RefreshSessionFamily, String> {

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select family from RefreshSessionFamily family where family.id = :familyId")
    Optional<RefreshSessionFamily> findByIdForUpdate(@Param("familyId") String familyId);

    void deleteAllByMemberUuid(UUID memberUuid);

    @Modifying
    @Query("delete from RefreshSessionFamily family where family.expiresAt <= :now")
    int deleteExpiredFamilies(@Param("now") Instant now);
}
