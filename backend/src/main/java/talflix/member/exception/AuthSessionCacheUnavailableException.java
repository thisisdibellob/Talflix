package talflix.member.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.ResponseStatus;

@ResponseStatus(
        code = HttpStatus.SERVICE_UNAVAILABLE,
        reason = "인증 서버를 일시적으로 사용할 수 없습니다."
)
public class AuthSessionCacheUnavailableException extends RuntimeException {

    public AuthSessionCacheUnavailableException(Throwable cause) {
        super("인증 서버를 일시적으로 사용할 수 없습니다.", cause);
    }
}
