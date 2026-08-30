package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import talflix.member.domain.Member;
import talflix.member.dto.SignupConfirmRequest;
import talflix.member.dto.SignupRequest;
import talflix.member.dto.SignupResponse;
import talflix.member.dto.SignupVerificationResendRequest;

import java.time.Instant;

@Service
@Slf4j
@RequiredArgsConstructor
public class SignupService {

    private final SignupAttemptLimiter attemptLimiter;
    private final SignupTransactionService transactionService;
    private final SignupVerificationMailDispatcher mailDispatcher;

    public SignupResponse request(SignupRequest request, String clientIp) {
        String email = Member.normalizeEmail(request.email());
        attemptLimiter.consume(clientIp, email);

        SignupEmailRequest mail = transactionService.createOrRenew(request);
        dispatch(mail);
        return response(email, mail.expiresAt());
    }

    public SignupResponse resend(SignupVerificationResendRequest request, String clientIp) {
        String email = Member.normalizeEmail(request.email());
        attemptLimiter.consume(clientIp, email);
        SignupEmailRequest mail = transactionService.renewToken(email).orElse(null);
        if (mail != null) {
            dispatch(mail);
            return response(email, mail.expiresAt());
        }

        // 가입 여부가 응답으로 드러나지 않도록 존재하지 않는 이메일에도 같은 형식을 반환한다.
        return response(email, Instant.now().plus(SignupTransactionService.VERIFICATION_TOKEN_TTL));
    }

    public void confirm(SignupConfirmRequest request) {
        transactionService.confirm(request);
    }

    private void dispatch(SignupEmailRequest mail) {
        try {
            mailDispatcher.dispatch(mail.recipient(), mail.verificationToken());
        } catch (RuntimeException exception) {
            log.error("[SIGNUP MAIL] Failed to enqueue delivery: {}", exception.getMessage());
        }
    }

    private SignupResponse response(String email, Instant expiresAt) {
        return new SignupResponse(email, true, expiresAt);
    }
}
