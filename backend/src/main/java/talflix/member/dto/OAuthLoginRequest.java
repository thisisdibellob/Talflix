package talflix.member.dto;

import jakarta.validation.constraints.NotBlank;

public record OAuthLoginRequest(
        @NotBlank String idToken,
        String nonce,
        String name
) {
}
