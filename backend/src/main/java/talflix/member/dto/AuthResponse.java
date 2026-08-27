package talflix.member.dto;

import java.time.LocalDateTime;

public record AuthResponse(
        String accessToken,
        LocalDateTime accessTokenExpiresAt,
        String refreshToken,
        LocalDateTime refreshTokenExpiresAt,
        MemberResponse member
) {
}
