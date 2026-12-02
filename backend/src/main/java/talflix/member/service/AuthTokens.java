package talflix.member.service;

import talflix.member.dto.AuthResponse;
import talflix.member.dto.MemberResponse;

import java.time.Instant;

/** 새로 만든 액세스·리프레시 토큰 한 쌍. 저장할 때는 해시만 쓴다. */
record AuthTokens(
        String accessToken,
        Instant accessTokenExpiresAt,
        String refreshToken,
        Instant refreshTokenExpiresAt
) {

    static AuthTokens create() {
        Instant now = Instant.now();
        return new AuthTokens(
                AuthTokenSupport.createToken(),
                now.plus(AuthTokenSupport.ACCESS_TOKEN_TTL),
                AuthTokenSupport.createToken(),
                now.plus(AuthTokenSupport.REFRESH_TOKEN_TTL)
        );
    }

    String accessTokenHash() {
        return AuthTokenSupport.hash(accessToken);
    }

    String refreshTokenHash() {
        return AuthTokenSupport.hash(refreshToken);
    }

    AuthResponse toResponse(MemberResponse member) {
        return new AuthResponse(
                accessToken,
                accessTokenExpiresAt,
                refreshToken,
                refreshTokenExpiresAt,
                member
        );
    }
}
