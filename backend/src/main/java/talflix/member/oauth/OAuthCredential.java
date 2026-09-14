package talflix.member.oauth;

public record OAuthCredential(
        String idToken,
        String nonce,
        String name
) {
}
