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

    // 트랜잭션 밖에서 회원 정보를 읽으므로 member를 함께 조회한다.
    @Query("select session from AuthSession session join fetch session.member where session.tokenHash = :tokenHash")
    Optional<AuthSession> findByTokenHash(@Param("tokenHash") String tokenHash);

    void deleteAllByMemberId(UUID memberId);

    int deleteByTokenHash(String tokenHash);

    void deleteAllByFamilyId(String familyId);

    @Query("select session.tokenHash from AuthSession session where session.member.id = :memberId")
    List<String> findTokenHashesByMemberId(@Param("memberId") UUID memberId);

    @Query("select session.tokenHash from AuthSession session where session.family.id = :familyId")
    List<String> findTokenHashesByFamilyId(@Param("familyId") String familyId);

    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query("delete from AuthSession session where session.expiresAt <= :now")
    int deleteExpiredSessions(@Param("now") Instant now);
}
