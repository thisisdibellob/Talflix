package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class SignupVerificationMailDispatcher {

    private final SignupVerificationMailSender mailSender;

    @Async("signupVerificationMailExecutor")
    public void dispatch(String recipient, String verificationToken) {
        try {
            mailSender.send(recipient, verificationToken);
        } catch (RuntimeException exception) {
            log.error("[SIGNUP MAIL] SES delivery failed: {}", exception.getMessage());
        }
    }
}
