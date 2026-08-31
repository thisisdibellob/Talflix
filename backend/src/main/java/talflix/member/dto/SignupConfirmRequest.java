package talflix.member.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SignupConfirmRequest(
        @NotBlank @Size(max = 512) String token
) {
}
