package talflix.member.oauth;

import talflix.member.domain.OAuthProvider;

public record OAuthIdentity(
        OAuthProvider provider,
        String subject,
        String email,
        String name,
        boolean emailVerified
) {
}
