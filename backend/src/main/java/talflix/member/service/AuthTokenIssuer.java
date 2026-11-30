package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import talflix.member.domain.AuthSession;
import talflix.member.domain.Member;
import talflix.member.domain.RefreshSession;
import talflix.member.domain.RefreshSessionFamily;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.MemberResponse;
import talflix.member.repository.AuthSessionRepository;
import talflix.member.repository.RefreshSessionFamilyRepository;
import talflix.member.repository.RefreshSessionRepository;

import java.time.Instant;

@Service
@RequiredArgsConstructor
public class AuthTokenIssuer {

    private final AuthSessionRepository authSessionRepository;
    private final RefreshSessionRepository refreshSessionRepository;
    private final RefreshSessionFamilyRepository familyRepository;
    private final LoginMethodResolver loginMethodResolver;

    public AuthResponse issue(Member member) {
        String accessToken = AuthTokenSupport.createToken();
        String refreshToken = AuthTokenSupport.createToken();
        Instant now = Instant.now();
        Instant accessTokenExpiresAt = now.plus(AuthTokenSupport.ACCESS_TOKEN_TTL);
        Instant refreshTokenExpiresAt = now.plus(AuthTokenSupport.REFRESH_TOKEN_TTL);
        String accessTokenHash = AuthTokenSupport.hash(accessToken);
        RefreshSessionFamily family = familyRepository.save(
                RefreshSessionFamily.create(member, refreshTokenExpiresAt)
        );

        authSessionRepository.save(AuthSession.create(
                member,
                family,
                accessTokenHash,
                accessTokenExpiresAt
        ));

        refreshSessionRepository.save(RefreshSession.create(
                member,
                family,
                AuthTokenSupport.hash(refreshToken),
                accessTokenHash,
                refreshTokenExpiresAt
        ));

        return new AuthResponse(
                accessToken,
                accessTokenExpiresAt,
                refreshToken,
                refreshTokenExpiresAt,
                MemberResponse.from(member, loginMethodResolver.resolve(member))
        );
    }
}
