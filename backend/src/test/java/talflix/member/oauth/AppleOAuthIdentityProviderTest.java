package talflix.member.oauth;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.domain.OAuthProvider;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.HexFormat;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class AppleOAuthIdentityProviderTest {

    private static final String RAW_NONCE = "secure-random-nonce";

    @Test
    void verifiesAppleIssuerAudienceEmailAndNonce() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("apple-id-token")).thenReturn(jwt(
                "https://appleid.apple.com",
                "com.thisisdebellob.talflix",
                "true",
                sha256(RAW_NONCE)
        ));
        AppleOAuthIdentityProvider provider = provider(decoder);

        OAuthIdentity identity = provider.verify(credential(RAW_NONCE));

        assertEquals(OAuthProvider.APPLE, identity.provider());
        assertEquals("apple-subject", identity.subject());
        assertEquals("private@privaterelay.appleid.com", identity.email());
        assertEquals("Apple 회원", identity.name());
    }

    @Test
    void acceptsBooleanEmailVerifiedClaim() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("apple-id-token")).thenReturn(jwt(
                "https://appleid.apple.com",
                "com.thisisdebellob.talflix",
                true,
                sha256(RAW_NONCE)
        ));

        OAuthIdentity identity = provider(decoder).verify(credential(RAW_NONCE));

        assertEquals("private@privaterelay.appleid.com", identity.email());
    }

    @Test
    void rejectsTokenIssuedForAnotherApp() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("apple-id-token")).thenReturn(jwt(
                "https://appleid.apple.com",
                "another.bundle.id",
                true,
                sha256(RAW_NONCE)
        ));

        assertThrows(ResponseStatusException.class, () -> provider(decoder).verify(credential(RAW_NONCE)));
    }

    @Test
    void rejectsTokenIssuedByAnotherIssuer() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("apple-id-token")).thenReturn(jwt(
                "https://issuer.example.com",
                "com.thisisdebellob.talflix",
                true,
                sha256(RAW_NONCE)
        ));

        assertThrows(ResponseStatusException.class, () -> provider(decoder).verify(credential(RAW_NONCE)));
    }

    @Test
    void rejectsUnverifiedEmail() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("apple-id-token")).thenReturn(jwt(
                "https://appleid.apple.com",
                "com.thisisdebellob.talflix",
                false,
                sha256(RAW_NONCE)
        ));

        assertThrows(ResponseStatusException.class, () -> provider(decoder).verify(credential(RAW_NONCE)));
    }

    @Test
    void rejectsMissingOrMismatchedNonce() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("apple-id-token")).thenReturn(jwt(
                "https://appleid.apple.com",
                "com.thisisdebellob.talflix",
                true,
                sha256(RAW_NONCE)
        ));
        AppleOAuthIdentityProvider provider = provider(decoder);

        assertThrows(ResponseStatusException.class, () -> provider.verify(credential(null)));
        assertThrows(ResponseStatusException.class, () -> provider.verify(credential("different-nonce")));
    }

    private AppleOAuthIdentityProvider provider(JwtDecoder decoder) {
        return new AppleOAuthIdentityProvider(
                true,
                "com.thisisdebellob.talflix",
                decoder
        );
    }

    private OAuthCredential credential(String nonce) {
        return new OAuthCredential("apple-id-token", nonce, "Apple 회원");
    }

    private Jwt jwt(String issuer, String audience, Object emailVerified, String nonce) {
        Instant now = Instant.now();
        return Jwt.withTokenValue("apple-id-token")
                .header("alg", "RS256")
                .issuer(issuer)
                .subject("apple-subject")
                .audience(List.of(audience))
                .issuedAt(now.minusSeconds(10))
                .expiresAt(now.plusSeconds(300))
                .claim("email", "PRIVATE@PRIVATERELAY.APPLEID.COM")
                .claim("email_verified", emailVerified)
                .claim("nonce", nonce)
                .build();
    }

    private String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (Exception exception) {
            throw new AssertionError(exception);
        }
    }
}
