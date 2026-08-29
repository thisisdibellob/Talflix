package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.AuthSession;
import talflix.member.domain.Member;
import talflix.member.domain.RefreshSession;
import talflix.member.domain.RefreshSessionFamily;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.LoginRequest;
import talflix.member.dto.MemberResponse;
import talflix.member.dto.SignupRequest;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.MemberRepository;
import talflix.member.repository.RefreshSessionFamilyRepository;
import talflix.member.repository.RefreshSessionRepository;
import talflix.member.security.MemberPrincipal;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MemberAuthService {

    private final MemberRepository memberRepository;
    private final AuthSessionRepository authSessionRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final RefreshSessionFamilyRepository familyRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthSessionCache authSessionCache;
    private final LoginAttemptLimiter loginAttemptLimiter;

    @Transactional
    public AuthResponse signup(SignupRequest request) {
        String email = Member.normalizeEmail(request.email());
        if (memberRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 가입된 이메일입니다.");
        }
        Member member = Member.createLocal(email, passwordEncoder.encode(request.password()), request.name());
        memberRepository.save(member);
        return issueTokenPair(member);
    }

    @Transactional
    public AuthResponse login(LoginRequest request, String clientIp) {
        String email = Member.normalizeEmail(request.email());
        loginAttemptLimiter.consume(clientIp, email);

        Member member = memberRepository.findByEmail(email)
                .orElseThrow(this::invalidCredentials);
        if (!passwordEncoder.matches(request.password(), member.getPasswordHash())) {
            throw invalidCredentials();
        }
        loginAttemptLimiter.clearEmailAttempts(email);
        member.recordLogin();
        return issueTokenPair(member);
    }

    public MemberResponse me(MemberPrincipal principal) {
        return new MemberResponse(
                principal.memberId(),
                principal.email(),
                principal.name(),
                principal.grade()
        );
    }

    public MemberPrincipal authenticate(String accessToken) {
        CachedAuthSession session = requireSession(accessToken);
        return new MemberPrincipal(
                session.memberId(),
                session.email(),
                session.name(),
                session.grade()
        );
    }

    @Transactional
    public void withdraw(UUID memberId) {
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        List<String> tokenHashes = authSessionRepository.findTokenHashesByMemberUuid(member.getUuid());
        authSessionCache.evictAllRequired(tokenHashes);
        refreshSessionRepository.deleteAllByMemberUuid(member.getUuid());
        authSessionRepository.deleteAllByMemberUuid(member.getUuid());
        familyRepository.deleteAllByMemberUuid(member.getUuid());
        memberRepository.delete(member);
    }

    private AuthResponse issueTokenPair(Member member) {
        String accessToken = AuthTokenSupport.createToken();
        String refreshToken = AuthTokenSupport.createToken();
        Instant now = Instant.now();
        Instant accessTokenExpiresAt = now.plus(AuthTokenSupport.ACCESS_TOKEN_TTL);
        Instant refreshTokenExpiresAt = now.plus(AuthTokenSupport.REFRESH_TOKEN_TTL);
        String accessTokenHash = AuthTokenSupport.hash(accessToken);
        RefreshSessionFamily family = familyRepository.save(
                RefreshSessionFamily.create(member, refreshTokenExpiresAt)
        );

        authSessionRepository.save(AuthSession.create(
                member,
                family,
                accessTokenHash,
                accessTokenExpiresAt
        ));

        refreshSessionRepository.save(RefreshSession.create(
                member,
                family,
                AuthTokenSupport.hash(refreshToken),
                accessTokenHash,
                refreshTokenExpiresAt
        ));

        return new AuthResponse(
                accessToken,
                accessTokenExpiresAt,
                refreshToken,
                refreshTokenExpiresAt,
                MemberResponse.from(member)
        );
    }

    private CachedAuthSession requireSession(String accessToken) {
        String token = extractToken(accessToken);
        String tokenHash = AuthTokenSupport.hash(token);

        // 레디스에서 찾기
        CachedAuthSession cachedSession = authSessionCache.find(tokenHash).orElse(null);
        if (cachedSession != null) {
            if (cachedSession.isExpired(Instant.now())) {
                authSessionCache.evict(tokenHash);
                throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 만료되었습니다.");
            }
            return cachedSession;
        }

        // DB에서 찾기
        AuthSession session = authSessionRepository.findByTokenHash(tokenHash)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        if (session.isExpired(Instant.now())) {
            authSessionCache.evict(tokenHash);
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 만료되었습니다.");
        }
        CachedAuthSession sessionData = CachedAuthSession.from(session);
        authSessionCache.put(tokenHash, sessionData);
        return sessionData;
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
