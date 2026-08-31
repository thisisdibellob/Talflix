package talflix.member.security;

import talflix.member.domain.Grade;

import java.util.UUID;

public record MemberPrincipal(
        UUID memberId,
        String email,
        String name,
        Grade grade
) {
}
