package talflix.escapemapsync.domain;

import java.util.List;

/**
 * 한 번의 반영 결과. 건수는 시트 데이터 행 기준이고, deleted만 DB에서 실제로 지운 맵 수다.
 *
 * @param total       읽은 데이터 행 수(빈 행 제외)
 * @param inserted    새로 추가한 맵 수
 * @param updated     값이 바뀌어 수정한 맵 수
 * @param unchanged   DB와 같아 그대로 둔 맵 수
 * @param deleted     이용불가로 표시되어 DB에서 삭제한 맵 수
 * @param unavailable 이용불가로 표시되어 반영하지 않은 행 수
 * @param invalid     형식 오류로 반영하지 않은 행 수
 * @param duplicate   같은 코드가 여러 행에 있어 반영하지 않은 행 수
 * @param issues      반영하지 않은 행 목록(시트 위치 순)
 */
public record EscapeMapSyncResult(
        int total,
        int inserted,
        int updated,
        int unchanged,
        int deleted,
        int unavailable,
        int invalid,
        int duplicate,
        List<EscapeMapSyncIssue> issues
) {
    public EscapeMapSyncResult {
        issues = List.copyOf(issues);
    }
}
