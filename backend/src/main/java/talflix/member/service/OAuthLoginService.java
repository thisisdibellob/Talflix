package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.member.domain.OAuthProvider;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.OAuthLoginRequest;
import talflix.member.oauth.OAuthCredential;
import talflix.member.oauth.OAuthIdentity;
import talflix.member.oauth.OAuthIdentityProviderRegistry;

import java.util.UUID;

@Service
@RequiredArgsConstructor
public class OAuthLoginService {

    private final OAuthIdentityProviderRegistry providerRegistry;
    private final OAuthAccountTransactionService accountTransactionService;
    private final MemberSnapshotRefresher memberSnapshotRefresher;

    public AuthResponse login(OAuthProvider provider, OAuthLoginRequest request) {
        OAuthIdentity identity = providerRegistry.verify(provider, toCredential(request));
        return accountTransactionService.login(identity);
    }

    public void link(UUID memberId, OAuthProvider provider, OAuthLoginRequest request) {
        OAuthIdentity identity = providerRegistry.verify(provider, toCredential(request));
        accountTransactionService.link(memberId, identity);
        // 세션에 저장된 로그인 수단을 갱신한다.
        memberSnapshotRefresher.refresh(memberId);
    }

    private OAuthCredential toCredential(OAuthLoginRequest request) {
        return new OAuthCredential(request.idToken(), request.nonce(), request.name());
    }
}
