package talflix.member.oauth;

import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Component;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.Member;
import talflix.member.domain.OAuthProvider;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;

@Component
public class AppleOAuthIdentityProvider implements OAuthIdentityProvider {

    private static final String APPLE_ISSUER = "https://appleid.apple.com";

    private final boolean enabled;
    private final String clientId;
    private final JwtDecoder jwtDecoder;

    @Autowired
    public AppleOAuthIdentityProvider(
            @Value("${talflix.auth.oauth.apple.enabled:false}") boolean enabled,
            @Value("${talflix.auth.oauth.apple.client-id:}") String clientId,
            @Value("${talflix.auth.oauth.apple.jwk-set-uri:https://appleid.apple.com/auth/keys}") String jwkSetUri
    ) {
        this(enabled, clientId, NimbusJwtDecoder.withJwkSetUri(jwkSetUri).build());
    }

    AppleOAuthIdentityProvider(boolean enabled, String clientId, JwtDecoder jwtDecoder) {
        this.enabled = enabled;
        this.clientId = clientId;
        this.jwtDecoder = jwtDecoder;
    }

    @Override
    public OAuthProvider provider() {
        return OAuthProvider.APPLE;
    }

    @Override
    public OAuthIdentity verify(OAuthCredential credential) {
        if (!enabled || clientId.isBlank()) {
            throw new ResponseStatusException(
                    HttpStatus.SERVICE_UNAVAILABLE,
                    "Apple 로그인이 아직 서버에 설정되지 않았습니다."
            );
        }
        if (credential.nonce() == null || credential.nonce().isBlank()) {
            throw invalidToken();
        }

        try {
            Jwt jwt = jwtDecoder.decode(credential.idToken());
            String issuer = jwt.getIssuer() == null ? null : jwt.getIssuer().toString();
            if (!APPLE_ISSUER.equals(issuer) || !jwt.getAudience().contains(clientId)) {
                throw invalidToken();
            }

            String subject = jwt.getSubject();
            String email = jwt.getClaimAsString("email");
            if (subject == null || subject.isBlank()
                    || email == null || email.isBlank()
                    || !isEmailVerified(jwt.getClaims().get("email_verified"))) {
                throw invalidToken();
            }

            String tokenNonce = jwt.getClaimAsString("nonce");
            if (!constantTimeEquals(sha256(credential.nonce()), tokenNonce)) {
                throw invalidToken();
            }

            return new OAuthIdentity(
                    provider(),
                    subject,
                    Member.normalizeEmail(email),
                    credential.name(),
                    true
            );
        } catch (JwtException exception) {
            throw invalidToken();
        }
    }

    private boolean isEmailVerified(Object value) {
        return Boolean.TRUE.equals(value)
                || "true".equalsIgnoreCase(String.valueOf(value));
    }

    private String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256을 사용할 수 없습니다.", exception);
        }
    }

    private boolean constantTimeEquals(String expected, String actual) {
        return actual != null && MessageDigest.isEqual(
                expected.getBytes(StandardCharsets.UTF_8),
                actual.getBytes(StandardCharsets.UTF_8)
        );
    }

    private ResponseStatusException invalidToken() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "Apple 인증 정보가 유효하지 않습니다.");
    }
}
