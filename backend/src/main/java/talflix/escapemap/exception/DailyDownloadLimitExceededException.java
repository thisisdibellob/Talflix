package talflix.escapemap.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

public class DailyDownloadLimitExceededException extends ResponseStatusException {

    public DailyDownloadLimitExceededException(int limit) {
        super(
                HttpStatus.TOO_MANY_REQUESTS,
                "하루 다운로드 한도 " + limit + "개를 모두 사용했습니다."
        );
    }
}
