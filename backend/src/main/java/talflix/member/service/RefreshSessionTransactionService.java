package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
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
import java.util.List;

@Service
@RequiredArgsConstructor
@Slf4j
public class RefreshSessionTransactionService {

    private static final String REUSE_REASON = "TOKEN_REUSE";
    private static final String LOGOUT_REASON = "LOGOUT";

    private final RefreshSessionRepository refreshSessionRepository;
    private final RefreshSessionFamilyRepository familyRepository;
    private final AuthSessionRepository authSessionRepository;
    private final AuthSessionCache authSessionCache;
    private final LoginMethodResolver loginMethodResolver;

    @Transactional
    public RefreshOutcome rotate(String refreshTokenHash) {
        String familyId = refreshSessionRepository.findFamilyIdByTokenHash(refreshTokenHash)
                .orElse(null);
        if (familyId == null) {
            return new RefreshOutcome.Invalid();
        }

        RefreshSessionFamily family = familyRepository.findByIdForUpdate(familyId).orElse(null);
        if (family == null) {
            return new RefreshOutcome.Invalid();
        }

        RefreshSession session = refreshSessionRepository
                .findByTokenHashAndFamilyId(refreshTokenHash, familyId)
                .orElse(null);
        if (session == null || !family.isActive()) {
            return new RefreshOutcome.Invalid();
        }

        // 토큰 재사용 감지시
        Instant now = Instant.now();
        if (session.isUsed()) {
            revokeFamily(family, now, REUSE_REASON);
            log.warn(
                    "[AUTH SECURITY] Refresh token reuse detected: memberId={}, familyId={}",
                    family.getMember().getUuid(),
                    familyId
            );
            return new RefreshOutcome.ReuseDetected();
        }
        if (!session.isActive() || session.isExpired(now) || family.isExpired(now)) {
            return new RefreshOutcome.Invalid();
        }

        authSessionCache.evictRequired(session.getAccessTokenHash());
        authSessionRepository.deleteByTokenHash(session.getAccessTokenHash());
        session.markUsed(now);

        String accessToken = AuthTokenSupport.createToken();
        String refreshToken = AuthTokenSupport.createToken();
        String accessTokenHash = AuthTokenSupport.hash(accessToken);
        Instant accessTokenExpiresAt = now.plus(AuthTokenSupport.ACCESS_TOKEN_TTL);
        Instant refreshTokenExpiresAt = now.plus(AuthTokenSupport.REFRESH_TOKEN_TTL);
        Member member = session.getMember();

        family.extendUntil(refreshTokenExpiresAt);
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

        return new RefreshOutcome.Success(new AuthResponse(
                accessToken,
                accessTokenExpiresAt,
                refreshToken,
                refreshTokenExpiresAt,
                MemberResponse.from(member, loginMethodResolver.resolve(member))
        ));
    }

    @Transactional
    public void logout(String refreshTokenHash) {
        String familyId = refreshSessionRepository.findFamilyIdByTokenHash(refreshTokenHash)
                .orElse(null);
        if (familyId == null) {
            return;
        }

        RefreshSessionFamily family = familyRepository.findByIdForUpdate(familyId).orElse(null);
        if (family == null || !family.isActive()) {
            return;
        }
        revokeFamily(family, Instant.now(), LOGOUT_REASON);
    }

    private void revokeFamily(RefreshSessionFamily family, Instant now, String reason) {
        String familyId = family.getId();
        List<String> tokenHashes = authSessionRepository.findTokenHashesByFamilyId(familyId);
        authSessionCache.evictAllRequired(tokenHashes);
        authSessionRepository.deleteAllByFamilyId(familyId);
        refreshSessionRepository.findAllByFamilyId(familyId)
                .forEach(session -> session.revoke(now));
        family.revoke(now, reason);
    }
}
