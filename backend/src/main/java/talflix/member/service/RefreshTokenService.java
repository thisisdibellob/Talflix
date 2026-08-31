package talflix.member.service;

import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.server.ResponseStatusException;
import talflix.member.dto.AuthResponse;
import talflix.member.dto.RefreshTokenRequest;

@Service
@RequiredArgsConstructor
public class RefreshTokenService {

    private final RefreshSessionTransactionService transactionService;

    public AuthResponse refresh(RefreshTokenRequest request) {
        RefreshOutcome outcome = transactionService.rotate(AuthTokenSupport.hash(request.refreshToken()));
        if (outcome instanceof RefreshOutcome.Success success) {
            return success.response();
        }
        throw invalidRefreshToken();
    }

    public void logout(String refreshToken) {
        transactionService.logout(AuthTokenSupport.hash(refreshToken));
    }

    private ResponseStatusException invalidRefreshToken() {
        return new ResponseStatusException(HttpStatus.UNAUTHORIZED, "리프레시 토큰이 유효하지 않습니다.");
    }
}
