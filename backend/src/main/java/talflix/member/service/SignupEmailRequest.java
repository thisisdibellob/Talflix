package talflix.member.service;

import java.time.Instant;

record SignupEmailRequest(
        String recipient,
        String verificationToken,
        Instant expiresAt
) {
}
