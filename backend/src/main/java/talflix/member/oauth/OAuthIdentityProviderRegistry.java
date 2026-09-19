package talflix.member.oauth;

import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.OAuthProvider;

import java.util.EnumMap;
import java.util.List;
import java.util.Map;

@Component
public class OAuthIdentityProviderRegistry {

    private final Map<OAuthProvider, OAuthIdentityProvider> providers;

    public OAuthIdentityProviderRegistry(List<OAuthIdentityProvider> providers) {
        EnumMap<OAuthProvider, OAuthIdentityProvider> indexed = new EnumMap<>(OAuthProvider.class);
        providers.forEach(provider -> indexed.put(provider.provider(), provider));
        this.providers = Map.copyOf(indexed);
    }

    public OAuthIdentity verify(OAuthProvider provider, OAuthCredential credential) {
        OAuthIdentityProvider identityProvider = providers.get(provider);
        if (identityProvider == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 로그인 제공자입니다.");
        }
        return identityProvider.verify(credential);
    }
}
