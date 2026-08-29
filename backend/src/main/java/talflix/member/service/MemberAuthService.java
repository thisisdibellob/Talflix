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
import talflix.member.dto.AuthResponse;
import talflix.member.dto.LoginRequest;
import talflix.member.dto.MemberResponse;
import talflix.member.dto.RefreshTokenRequest;
import talflix.member.dto.SignupRequest;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.MemberRepository;
import talflix.member.repository.RefreshSessionRepository;
import talflix.member.security.MemberPrincipal;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Duration;
import java.time.Instant;
import java.util.Base64;
import java.util.List;
import java.util.UUID;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MemberAuthService {

    private static final int ACCESS_TOKEN_MINUTES = 30;  // 30분
    private static final int REFRESH_TOKEN_DAYS = 30;  // 30일
    private static final Duration ACCESS_TOKEN_TTL = Duration.ofMinutes(ACCESS_TOKEN_MINUTES);
    private static final Duration REFRESH_TOKEN_TTL = Duration.ofDays(REFRESH_TOKEN_DAYS);
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final MemberRepository memberRepository;
    private final AuthSessionRepository authSessionRepository;
    private final RefreshSessionRepository refreshSessionRepository;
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
    public AuthResponse refresh(RefreshTokenRequest request) {
        RefreshSession refreshSession = refreshSessionRepository.findByTokenHashForUpdate(hash(request.refreshToken()))
                .orElseThrow(this::invalidRefreshToken);
        Instant now = Instant.now();
        if (refreshSession.isExpired(now)) {
            throw invalidRefreshToken();
        }

        authSessionCache.evictRequired(refreshSession.getAccessTokenHash());
        authSessionRepository.deleteByTokenHash(refreshSession.getAccessTokenHash());

        String accessToken = createToken();
        String refreshToken = createToken();
        Instant accessTokenExpiresAt = now.plus(ACCESS_TOKEN_TTL);
        Instant refreshTokenExpiresAt = now.plus(REFRESH_TOKEN_TTL);
        Member member = refreshSession.getMember();

        String accessTokenHash = hash(accessToken);
        authSessionRepository.save(AuthSession.create(member, accessTokenHash, accessTokenExpiresAt));
        refreshSession.rotate(hash(refreshToken), accessTokenHash, refreshTokenExpiresAt);

        return new AuthResponse(
                accessToken,
                accessTokenExpiresAt,
                refreshToken,
                refreshTokenExpiresAt,
                MemberResponse.from(member)
        );
    }

    @Transactional
    public void logout(String refreshToken) {
        RefreshSession refreshSession = refreshSessionRepository.findByTokenHashForUpdate(hash(refreshToken))
                .orElse(null);
        if (refreshSession == null) {
            return;
        }
        authSessionCache.evictRequired(refreshSession.getAccessTokenHash());
        authSessionRepository.deleteByTokenHash(refreshSession.getAccessTokenHash());
        refreshSessionRepository.delete(refreshSession);
    }

    @Transactional
    public void withdraw(UUID memberId) {
        Member member = memberRepository.findById(memberId)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        List<String> tokenHashes = authSessionRepository.findTokenHashesByMemberUuid(member.getUuid());
        authSessionCache.evictAllRequired(tokenHashes);
        refreshSessionRepository.deleteAllByMemberUuid(member.getUuid());
        authSessionRepository.deleteAllByMemberUuid(member.getUuid());
        memberRepository.delete(member);
    }

    private AuthResponse issueTokenPair(Member member) {
        String accessToken = createToken();
        String refreshToken = createToken();
        Instant now = Instant.now();
        Instant accessTokenExpiresAt = now.plus(ACCESS_TOKEN_TTL);
        Instant refreshTokenExpiresAt = now.plus(REFRESH_TOKEN_TTL);
        String accessTokenHash = hash(accessToken);

        authSessionRepository.save(AuthSession.create(
                member,
                accessTokenHash,
                accessTokenExpiresAt
        ));

        refreshSessionRepository.save(RefreshSession.create(
                member,
                hash(refreshToken),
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

    private String createToken() {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }

    private CachedAuthSession requireSession(String accessToken) {
        String token = extractToken(accessToken);
        String tokenHash = hash(token);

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

    private String hash(String token) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(token.getBytes(StandardCharsets.UTF_8));
            return java.util.HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException(exception);
        }
    }

    private ResponseStatusException invalidCredentials() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "이메일 또는 비밀번호가 올바르지 않습니다.");
    }

    private ResponseStatusException invalidRefreshToken() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "리프레시 토큰이 유효하지 않습니다.");
    }

}
