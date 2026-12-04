package talflix.escapemapsync.domain;

// tab: 행이 있는 구글 시트 탭 이름, rowNumber: 시트 화면 기준 행 번호(헤더가 1행)
public record EscapeMapRow(
        String tab,
        long rowNumber,
        String code,
        String quality,
        String difficulty,
        String playtime,
        String title,
        String releaseDate,
        String players,
        String creator,
        String language,
        String genres,
        String licence,
        String sourceUrl,
        String source,
        String unavailable
) {
    public String displayCode() {
        return code == null || code.isBlank() ? "<빈 코드>" : code.trim();
    }

    public String location() {
        return tab + " 탭 " + rowNumber + "행";
    }
}
