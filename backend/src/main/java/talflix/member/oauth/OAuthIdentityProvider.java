package talflix.member.oauth;

import talflix.member.domain.OAuthProvider;

public interface OAuthIdentityProvider {

    OAuthProvider provider();

    OAuthIdentity verify(OAuthCredential credential);
}
