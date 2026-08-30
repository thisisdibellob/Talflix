package talflix.member.dto;

import java.time.Instant;

public record SignupResponse(
        String email,
        boolean verificationRequired,
        Instant verificationExpiresAt
) {
}
