package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.member.domain.OAuthProvider;
import talflix.member.dto.AuthResponse;
import talflix.member.oauth.OAuthIdentity;
import talflix.member.oauth.OAuthIdentityProviderRegistry;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OAuthLoginService {

    private final OAuthIdentityProviderRegistry providerRegistry;
    private final OAuthAccountTransactionService accountTransactionService;

    public AuthResponse login(OAuthProvider provider, String idToken) {
        OAuthIdentity identity = providerRegistry.verify(provider, idToken);
        return accountTransactionService.login(identity);
    }

    public void link(UUID memberId, OAuthProvider provider, String idToken) {
        OAuthIdentity identity = providerRegistry.verify(provider, idToken);
        accountTransactionService.link(memberId, identity);
    }
}
