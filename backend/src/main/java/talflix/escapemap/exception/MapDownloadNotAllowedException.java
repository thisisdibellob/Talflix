package talflix.escapemap.exception;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

/** 앱에서 직접 다운로드를 허용하지 않는 라이선스의 맵을 요청했을 때 발생한다. */
public class MapDownloadNotAllowedException extends ResponseStatusException {

    public static final String MESSAGE = "다운로드할 수 없는 맵입니다.";

    public MapDownloadNotAllowedException() {
        super(HttpStatus.FORBIDDEN, MESSAGE);
    }
}
