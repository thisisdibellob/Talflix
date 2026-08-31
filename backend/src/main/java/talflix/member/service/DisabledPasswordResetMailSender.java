package talflix.member.service;

import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@ConditionalOnProperty(
        name = "talflix.mail.enabled",
        havingValue = "false",
        matchIfMissing = true
)
public class DisabledPasswordResetMailSender implements PasswordResetMailSender {

    @Override
    public void send(String recipient, String resetToken) {
        log.info("[PASSWORD RESET MAIL] Mail delivery is disabled; request was not sent");
    }
}
