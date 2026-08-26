package talflix.member.dto;

import java.time.LocalDateTime;

public record AuthResponse(
        String accessToken,
        LocalDateTime expiresAt,
        MemberResponse member
    ) {
}
