package talflix.escapemapsync.domain;

public record EscapeMapRow(
        String sourceFile,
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
        return sourceFile + " " + rowNumber + "행";
    }
}
