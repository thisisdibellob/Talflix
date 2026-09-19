package talflix.member.oauth;

import org.junit.jupiter.api.Test;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.web.server.ResponseStatusException;

import java.time.Instant;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class GoogleOAuthIdentityProviderTest {

    @Test
    void verifiesGoogleIssuerAudienceAndVerifiedEmail() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("google-id-token")).thenReturn(jwt(
                "web-client-id",
                "mobile-client-id",
                true
        ));
        GoogleOAuthIdentityProvider provider = new GoogleOAuthIdentityProvider(
                true,
                "web-client-id",
                decoder
        );

        OAuthIdentity identity = provider.verify(credential());

        assertEquals("google-subject", identity.subject());
        assertEquals("member@example.com", identity.email());
        assertEquals("Google 회원", identity.name());
    }

    @Test
    void rejectsTokenIssuedForAnotherClient() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("google-id-token")).thenReturn(jwt(
                "another-client-id",
                "mobile-client-id",
                true
        ));
        GoogleOAuthIdentityProvider provider = new GoogleOAuthIdentityProvider(
                true,
                "web-client-id",
                decoder
        );

        assertThrows(ResponseStatusException.class, () -> provider.verify(credential()));
    }

    @Test
    void rejectsUnverifiedEmail() {
        JwtDecoder decoder = mock(JwtDecoder.class);
        when(decoder.decode("google-id-token")).thenReturn(jwt(
                "web-client-id",
                "mobile-client-id",
                false
        ));
        GoogleOAuthIdentityProvider provider = new GoogleOAuthIdentityProvider(
                true,
                "web-client-id",
                decoder
        );

        assertThrows(ResponseStatusException.class, () -> provider.verify(credential()));
    }

    private OAuthCredential credential() {
        return new OAuthCredential("google-id-token", null, null);
    }

    private Jwt jwt(String audience, String authorizedParty, boolean emailVerified) {
        Instant now = Instant.now();
        return Jwt.withTokenValue("google-id-token")
                .header("alg", "RS256")
                .issuer("https://accounts.google.com")
                .subject("google-subject")
                .audience(List.of(audience))
                .issuedAt(now.minusSeconds(10))
                .expiresAt(now.plusSeconds(300))
                .claim("azp", authorizedParty)
                .claim("email", "MEMBER@EXAMPLE.COM")
                .claim("email_verified", emailVerified)
                .claim("name", "Google 회원")
                .build();
    }
}
