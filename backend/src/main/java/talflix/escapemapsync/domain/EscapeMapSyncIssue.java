package talflix.escapemapsync.domain;

/**
 * 반영에서 빠진 행 하나와 그 이유. 시트의 '반영오류' 탭에 한 줄로 기록된다.
 */
public record EscapeMapSyncIssue(
        String tab,
        long rowNumber,
        String code,
        Type type,
        String reason
) {
    public enum Type {
        INVALID("오류"),
        DUPLICATE("중복"),
        UNAVAILABLE("이용불가");

        private final String label;

        Type(String label) {
            this.label = label;
        }

        public String label() {
            return label;
        }
    }

    public static EscapeMapSyncIssue of(EscapeMapRow row, Type type, String reason) {
        return new EscapeMapSyncIssue(row.tab(), row.rowNumber(), row.displayCode(), type, reason);
    }

    public static EscapeMapSyncIssue of(EscapeMapSeed seed, Type type, String reason) {
        return new EscapeMapSyncIssue(seed.tab(), seed.rowNumber(), seed.code(), type, reason);
    }
}
