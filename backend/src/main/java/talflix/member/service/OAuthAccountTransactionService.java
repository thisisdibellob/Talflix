package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.Member;
import talflix.member.domain.MemberIdentity;
import talflix.member.domain.OAuthProvider;
import talflix.member.dto.AuthResponse;
import talflix.member.oauth.OAuthIdentity;
import talflix.member.repository.MemberIdentityRepository;
import talflix.member.repository.MemberRepository;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OAuthAccountTransactionService {

    private final MemberRepository memberRepository;
    private final MemberIdentityRepository identityRepository;
    private final AuthTokenIssuer authTokenIssuer;

    @Transactional
    public AuthResponse login(OAuthIdentity identity) {
        Member member = identityRepository
                .findByProviderAndProviderSubject(identity.provider(), identity.subject())
                .map(MemberIdentity::getMember)
                .orElseGet(() -> createMember(identity));

        member.recordLogin();
        return authTokenIssuer.issue(member);
    }

    @Transactional
    public void link(UUID memberId, OAuthIdentity identity) {
        if (identityRepository.existsByProviderAndProviderSubject(identity.provider(), identity.subject())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 다른 계정에 연결된 소셜 계정입니다.");
        }
        if (identityRepository.existsByMemberUuidAndProvider(memberId, identity.provider())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 해당 로그인 제공자가 연결되어 있습니다.");
        }

        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        identityRepository.save(MemberIdentity.create(
                member,
                identity.provider(),
                identity.subject(),
                identity.email()
        ));
    }

    private Member createMember(OAuthIdentity identity) {
        if (!identity.emailVerified()) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "인증되지 않은 이메일입니다.");
        }
        if (memberRepository.existsByEmail(identity.email())) {
            throw new ResponseStatusException(
                    HttpStatus.CONFLICT,
                    "같은 이메일의 Talflix 계정이 있습니다. 기존 계정으로 로그인한 뒤 Google 계정을 연결해 주세요."
            );
        }

        Member member = memberRepository.save(Member.createOAuth(
                identity.email(),
                identity.name(),
                identity.provider().name()
        ));
        identityRepository.save(MemberIdentity.create(
                member,
                identity.provider(),
                identity.subject(),
                identity.email()
        ));
        return member;
    }
}
