package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.Member;
import talflix.member.domain.PendingSignup;
import talflix.member.dto.SignupConfirmRequest;
import talflix.member.dto.SignupRequest;
import talflix.member.repository.MemberRepository;
import talflix.member.repository.PendingSignupRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SignupTransactionService {

    static final Duration VERIFICATION_TOKEN_TTL = Duration.ofMinutes(5);

    private final MemberRepository memberRepository;
    private final PendingSignupRepository pendingSignupRepository;
    private final PasswordEncoder passwordEncoder;

    @Transactional
    public SignupEmailRequest createOrRenew(SignupRequest request) {
        String email = Member.normalizeEmail(request.email());
        if (memberRepository.existsByEmail(email)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 가입된 이메일입니다.");
        }

        String verificationToken = AuthTokenSupport.createToken();
        String tokenHash = AuthTokenSupport.hash(verificationToken);
        Instant expiresAt = Instant.now().plus(VERIFICATION_TOKEN_TTL);
        String passwordHash = passwordEncoder.encode(request.password());

        PendingSignup pendingSignup = pendingSignupRepository.findByEmailForUpdate(email)
                .orElse(null);
        if (pendingSignup == null) {
            pendingSignup = PendingSignup.create(
                    email,
                    passwordHash,
                    request.name(),
                    tokenHash,
                    expiresAt
            );
        } else {
            pendingSignup.renew(passwordHash, request.name(), tokenHash, expiresAt);
        }
        pendingSignupRepository.save(pendingSignup);

        return new SignupEmailRequest(email, verificationToken, expiresAt);
    }

    @Transactional
    public Optional<SignupEmailRequest> renewToken(String normalizedEmail) {
        if (memberRepository.existsByEmail(normalizedEmail)) {
            return Optional.empty();
        }

        PendingSignup pendingSignup = pendingSignupRepository
                .findByEmailForUpdate(normalizedEmail)
                .orElse(null);
        if (pendingSignup == null) {
            return Optional.empty();
        }

        String verificationToken = AuthTokenSupport.createToken();
        Instant expiresAt = Instant.now().plus(VERIFICATION_TOKEN_TTL);
        pendingSignup.renewToken(AuthTokenSupport.hash(verificationToken), expiresAt);
        return Optional.of(new SignupEmailRequest(
                normalizedEmail,
                verificationToken,
                expiresAt
        ));
    }

    @Transactional
    public void confirm(SignupConfirmRequest request) {
        PendingSignup pendingSignup = pendingSignupRepository
                .findByTokenHashForUpdate(AuthTokenSupport.hash(request.token()))
                .orElseThrow(this::invalidVerificationToken);

        if (pendingSignup.isExpired(Instant.now())) {
            throw invalidVerificationToken();
        }
        if (memberRepository.existsByEmail(pendingSignup.getEmail())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "이미 가입된 이메일입니다.");
        }

        Member member = Member.createLocal(
                pendingSignup.getEmail(),
                pendingSignup.getPasswordHash(),
                pendingSignup.getName()
        );
        memberRepository.save(member);
        pendingSignupRepository.delete(pendingSignup);
    }

    private ResponseStatusException invalidVerificationToken() {
        return new ResponseStatusException(
                HttpStatus.BAD_REQUEST,
                "회원가입 인증 링크가 유효하지 않거나 만료되었습니다."
        );
    }
}
