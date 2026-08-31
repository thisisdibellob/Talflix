package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class PasswordResetMailDispatcher {

    private final PasswordResetMailSender mailSender;

    @Async("passwordResetMailExecutor")
    public void dispatch(String recipient, String resetToken) {
        try {
            mailSender.send(recipient, resetToken);
        } catch (RuntimeException exception) {
            log.error(
                    "[PASSWORD RESET MAIL] SES delivery failed: {}",
                    exception.getMessage()
            );
        }
    }
}
