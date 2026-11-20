package talflix.member.dto;

import java.util.List;

public record MyPageRequest(
        List<String> codes
) {
}
