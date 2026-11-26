package talflix.member.repository;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.Member;

import java.util.Optional;
import java.util.UUID;

public interface MemberRepository extends JpaRepository<Member, UUID> {

    Optional<Member> findByEmail(String email);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select member from Member member where member.uuid = :uuid")
    Optional<Member> findByUuidForUpdate(@Param("uuid") UUID uuid);

    boolean existsByEmail(String email);

    boolean existsByUuidAndPasswordHashIsNotNull(UUID uuid);
}
