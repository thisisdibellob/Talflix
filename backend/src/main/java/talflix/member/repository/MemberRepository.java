package talflix.member.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import talflix.member.domain.Member;

import java.util.Optional;
import java.util.UUID;

public interface MemberRepository extends JpaRepository<Member, UUID> {

    Optional<Member> findByEmail(String email);

    boolean existsByEmail(String email);
}
