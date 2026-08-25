package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.AuthSession;
import talflix.member.domain.Member;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.LoginRequest;
import talflix.member.dto.MemberResponse;
import talflix.member.dto.SignupRequest;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.MemberRepository;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.LocalDateTime;
import java.util.Base64;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class MemberAuthService {

    private static final int SESSION_DAYS = 30;
    private static final SecureRandom SECURE_RANDOM = new SecureRandom();

    private final MemberRepository memberRepository;
    private final AuthSessionRepository authSessionRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public AuthResponse signup(SignupRequest request) {
        String email = Member.normalizeEmail(request.email());
        if (memberRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 가입된 이메일입니다.");
        }
        Member member = Member.createLocal(email, passwordEncoder.encode(request.password()), request.name());
        memberRepository.save(member);
        return issueSession(member);
    }

    @Transactional
    public AuthResponse login(LoginRequest request) {
        Member member = memberRepository.findByEmail(Member.normalizeEmail(request.email()))
                .orElseThrow(this::invalidCredentials);
        if (!passwordEncoder.matches(request.password(), member.getPasswordHash())) {
            throw invalidCredentials();
        }
        member.recordLogin();
        return issueSession(member);
    }

    public MemberResponse me(String bearerToken) {
        return MemberResponse.from(requireSession(bearerToken).getMember());
    }

    @Transactional
    public void logout(String bearerToken) {
        AuthSession session = requireSession(bearerToken);
        authSessionRepository.delete(session);
    }

    @Transactional
    public void withdraw(String bearerToken) {
        Member member = requireSession(bearerToken).getMember();
        authSessionRepository.deleteAllByMemberUuid(member.getUuid());
        memberRepository.delete(member);
    }

    private AuthResponse issueSession(Member member) {
        byte[] bytes = new byte[32];
        SECURE_RANDOM.nextBytes(bytes);
        String token = Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
        LocalDateTime expiresAt = LocalDateTime.now().plusDays(SESSION_DAYS);
        authSessionRepository.save(AuthSession.create(member, hash(token), expiresAt));
        return new AuthResponse(token, expiresAt, MemberResponse.from(member));
    }

    private AuthSession requireSession(String bearerToken) {
        String token = extractToken(bearerToken);
        AuthSession session = authSessionRepository.findByTokenHash(hash(token))
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다."));
        if (session.isExpired(LocalDateTime.now())) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 만료되었습니다.");
        }
        return session;
    }

    private String extractToken(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ") || authorization.length() <= 7) {
            throw new ResponseStatusException(HttpStatus.UNAUTHORIZED, "로그인이 필요합니다.");
        }
        return authorization.substring(7).trim();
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
}
