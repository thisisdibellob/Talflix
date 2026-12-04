package talflix.escapemapsync.domain;

import java.util.List;

/**
 * 시트 내용 문제로 반영 전체가 취소된 경우. 그때까지 찾은 문제 행을 함께 들고 있어서
 * 시트의 '반영오류' 탭에 원인을 남길 수 있다.
 * 시트 내용 오류로 분류되도록 IllegalStateException을 상속한다.
 */
public class EscapeMapSyncFailedException extends IllegalStateException {

    private final transient List<EscapeMapSyncIssue> issues;

    public EscapeMapSyncFailedException(String message, List<EscapeMapSyncIssue> issues) {
        super(message);
        this.issues = List.copyOf(issues);
    }

    public List<EscapeMapSyncIssue> issues() {
        return issues;
    }
}
