package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import talflix.member.domain.Member;
import talflix.member.dto.PasswordResetConfirmRequest;
import talflix.member.dto.PasswordResetRequest;

@Service
@Slf4j
@RequiredArgsConstructor
public class PasswordResetService {

    private final PasswordResetAttemptLimiter attemptLimiter;
    private final PasswordResetTransactionService transactionService;
    private final PasswordResetMailDispatcher mailDispatcher;

    public void request(PasswordResetRequest request, String clientIp) {
        String email = Member.normalizeEmail(request.email());
        if (!attemptLimiter.allow(clientIp, email)) {
            return;
        }

        transactionService.createToken(email).ifPresent(mail -> {
            try {
                mailDispatcher.dispatch(mail.recipient(), mail.resetToken());
            } catch (RuntimeException exception) {
                log.error(
                        "[PASSWORD RESET MAIL] Failed to enqueue delivery: {}",
                        exception.getMessage()
                );
            }
        });
    }

    public void confirm(PasswordResetConfirmRequest request) {
        transactionService.confirm(request);
    }
}
