package talflix.member.repository;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import talflix.member.domain.MemberIdentity;
import talflix.member.domain.OAuthProvider;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface MemberIdentityRepository extends JpaRepository<MemberIdentity, Long> {

    Optional<MemberIdentity> findByProviderAndProviderSubject(OAuthProvider provider, String providerSubject);

    boolean existsByProviderAndProviderSubject(OAuthProvider provider, String providerSubject);

    boolean existsByMemberUuidAndProvider(UUID memberUuid, OAuthProvider provider);

    @Query("select identity.provider from MemberIdentity identity where identity.member.uuid = :memberUuid")
    List<OAuthProvider> findProvidersByMemberUuid(@Param("memberUuid") UUID memberUuid);
}
