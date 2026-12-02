package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.Member;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.LoginRequest;
import talflix.member.dto.MemberResponse;
import talflix.member.repository.MemberRepository;
import talflix.member.security.MemberPrincipal;

import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MemberAuthService {

    private final MemberRepository memberRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthSessionStore authSessionStore;
    private final MemberSessionRevoker memberSessionRevoker;
    private final LoginAttemptLimiter loginAttemptLimiter;
    private final AuthTokenIssuer authTokenIssuer;
    private final LoginMethodResolver loginMethodResolver;

    @Transactional
    public AuthResponse login(LoginRequest request, String clientIp) {
        String email = Member.normalizeEmail(request.email());
        loginAttemptLimiter.consume(clientIp, email);

        Member member = memberRepository.findByEmail(email)
                .orElseThrow(this::invalidCredentials);
        if (member.getPasswordHash() == null
                || !passwordEncoder.matches(request.password(), member.getPasswordHash())) {
            throw invalidCredentials();
        }
        loginAttemptLimiter.clearEmailAttempts(email);
        member.recordLogin();
        return authTokenIssuer.issue(member);
    }

    public MemberResponse me(MemberPrincipal principal) {
        return new MemberResponse(
                principal.memberId(),
                principal.email(),
                principal.name(),
                principal.grade(),
                loginMethodResolver.resolve(principal.memberId())
        );
    }

    // Redis만 조회하므로 DB 커넥션을 잡지 않도록 새 트랜잭션을 시작하지 않는다.
    @Transactional(propagation = Propagation.SUPPORTS, readOnly = true)
    public MemberPrincipal authenticate(String accessToken) {
        MemberResponse member = authSessionStore.findMember(AuthTokenSupport.hash(extractToken(accessToken)))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        return new MemberPrincipal(
                member.id(),
                member.email(),
                member.name(),
                member.grade()
        );
    }

    @Transactional
    public void withdraw(UUID memberId) {
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        memberSessionRevoker.revokeAll(member.getId());
        memberRepository.delete(member);
    }

    private String extractToken(String bearerToken) {
        if (bearerToken == null || !bearerToken.startsWith("Bearer ") || bearerToken.length() <= 7) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        return bearerToken.substring(7).trim();
    }

    private ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않습니다.");
    }

}
