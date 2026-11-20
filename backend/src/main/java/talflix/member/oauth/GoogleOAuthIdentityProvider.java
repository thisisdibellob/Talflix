package talflix.member.oauth;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.OAuthProvider;
import talflix.member.domain.Member;

import java.util.Set;

@Component
public class GoogleOAuthIdentityProvider implements OAuthIdentityProvider {

    private static final Set<String> ALLOWED_ISSUERS = Set.of(
            "accounts.google.com",
            "https://accounts.google.com"
    );

    private final boolean enabled;
    private final String clientId;
    private final JwtDecoder jwtDecoder;

    @Autowired
    public GoogleOAuthIdentityProvider(
            @Value("${talflix.auth.oauth.google.enabled:false}") boolean enabled,
            @Value("${talflix.auth.oauth.google.client-id:}") String clientId,
            @Value("${talflix.auth.oauth.google.jwk-set-uri:https://www.googleapis.com/oauth2/v3/certs}") String jwkSetUri
    ) {
        this(enabled, clientId, NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build());
    }

    GoogleOAuthIdentityProvider(boolean enabled, String clientId, JwtDecoder jwtDecoder) {
        this.enabled = enabled;
        this.clientId = clientId;
        this.jwtDecoder = jwtDecoder;
    }

    @Override
    public OAuthProvider provider() {
        return OAuthProvider.GOOGLE;
    }

    @Override
    public OAuthIdentity verify(OAuthCredential credential) {
        if (!enabled || clientId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Google 로그인이 아직 서버에 설정되지 않았습니다."
            );
        }

        try {
            Jwt jwt = jwtDecoder.decode(credential.idToken());
            String issuer = jwt.getIssuer() == null ? null : jwt.getIssuer().toString();
            if (!ALLOWED_ISSUERS.contains(issuer)
                    || !jwt.getAudience().contains(clientId)) {
                throw invalidToken();
            }

            String subject = jwt.getSubject();
            String email = jwt.getClaimAsString("email");
            Boolean emailVerified = jwt.getClaimAsBoolean("email_verified");
            if (subject == null || subject.isBlank()
                    || email == null || email.isBlank()
                    || !Boolean.TRUE.equals(emailVerified)) {
                throw invalidToken();
            }

            return new OAuthIdentity(
                    provider(),
                    subject,
                    Member.normalizeEmail(email),
                    jwt.getClaimAsString("name"),
                    true
            );
        } catch (JwtException exception) {
            throw invalidToken();
        }
    }

    private ResponseStatusException invalidToken() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Google 인증 정보가 유효하지 않습니다.");
    }
}
