package talflix.member.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.RefreshTokenRequest;

/** 토큰 갱신과 로그아웃. 세션은 Redis에만 있으므로 DB를 쓰지 않는다. */
@Service
@Slf4j
@RequiredArgsConstructor
public class RefreshTokenService {

    private final AuthSessionStore authSessionStore;
    private final MemberSnapshotRefresher memberSnapshotRefresher;

    public AuthResponse refresh(RefreshTokenRequest request) {
        AuthTokens tokens = AuthTokens.create();
        AuthSessionStore.Rotation rotation = authSessionStore.rotate(
                AuthTokenSupport.hash(request.refreshToken()),
                tokens
        );

        return switch (rotation.status()) {
            case OK -> {
                memberSnapshotRefresher.refresh(rotation.member().id());
                yield tokens.toResponse(rotation.member());
            }
            case REUSE -> {
                log.warn("[AUTH SECURITY] Refresh token reuse detected: familyId={}", rotation.familyId());
                throw invalidRefreshToken();
            }
            // Redis에 없는 토큰: 만료되었거나, Redis가 초기화되었거나, 세션을 옮기기 전에 발급된 토큰
            case INVALID, UNKNOWN -> throw invalidRefreshToken();
        };
    }

    public void logout(String refreshToken) {
        authSessionStore.revokeByRefreshToken(AuthTokenSupport.hash(refreshToken));
    }

    private ResponseStatusException invalidRefreshToken() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "리프레시 토큰이 유효하지 않습니다.");
    }
}
