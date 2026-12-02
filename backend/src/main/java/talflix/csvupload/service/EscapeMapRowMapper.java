package talflix.csvupload.service;

import talflix.csvupload.domain.EscapeMapCsvRow;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/**
 * CSV 파일과 구글 시트가 같은 헤더 규칙으로 행을 읽도록 공통 변환을 담당한다.
 */
public final class EscapeMapRowMapper {

    // 영문 헤더와 한글 헤더를 모두 허용한다
    private static final Map<String, List<String>> HEADER_ALIASES = Map.ofEntries(
            Map.entry("code", List.of("code", "코드")),
            Map.entry("quality", List.of("quality", "퀄리티")),
            Map.entry("difficulty", List.of("difficulty", "난이도")),
            Map.entry("playtime", List.of("playtime", "플레이타임")),
            Map.entry("title", List.of("title", "제목")),
            Map.entry("releaseDate", List.of("releaseDate", "출시일")),
            Map.entry("players", List.of("players", "인원")),
            Map.entry("creator", List.of("creator", "제작자")),
            Map.entry("language", List.of("language", "언어")),
            Map.entry("genres", List.of("genres", "장르")),
            Map.entry("licence", List.of("licence", "license", "라이선스", "라이센스")),
            Map.entry("sourceUrl", List.of("sourceUrl", "출처")),
            Map.entry("source", List.of("source", "출처구분")),
            Map.entry("unavailable", List.of("unavailable", "이용불가"))
    );

    private EscapeMapRowMapper() {
    }

    // 헤더 행(셀 목록)을 헤더명 → 열 번호 맵으로 바꾼다. 같은 이름이 여러 번 나오면 첫 번째 열을 쓴다
    public static Map<String, Integer> indexHeaders(List<String> headerRow) {
        Map<String, Integer> indexes = new LinkedHashMap<>();

        for (int i = 0; i < headerRow.size(); i++) {
            String header = headerRow.get(i) == null ? "" : headerRow.get(i).trim();

            if (!header.isEmpty()) {
                indexes.putIfAbsent(header, i);
            }
        }

        return indexes;
    }

    public static Headers resolveHeaders(String sourceName, Map<String, Integer> headerIndexes) {
        return new Headers(
                requiredHeader(sourceName, headerIndexes, "code"),
                requiredHeader(sourceName, headerIndexes, "quality"),
                requiredHeader(sourceName, headerIndexes, "difficulty"),
                requiredHeader(sourceName, headerIndexes, "playtime"),
                requiredHeader(sourceName, headerIndexes, "title"),
                requiredHeader(sourceName, headerIndexes, "releaseDate"),
                requiredHeader(sourceName, headerIndexes, "players"),
                requiredHeader(sourceName, headerIndexes, "creator"),
                requiredHeader(sourceName, headerIndexes, "language"),
                requiredHeader(sourceName, headerIndexes, "genres"),
                requiredHeader(sourceName, headerIndexes, "licence"),
                requiredHeader(sourceName, headerIndexes, "sourceUrl"),
                optionalHeader(headerIndexes, "source"),
                optionalHeader(headerIndexes, "unavailable")
        );
    }

    // 행 끝의 빈 셀이 생략된 경우(구글 시트 응답, 짧은 CSV 행)도 빈 값으로 채워서 변환한다
    public static EscapeMapCsvRow toRow(
            String sourceName,
            long rowNumber,
            List<String> values,
            Headers headers
    ) {
        return new EscapeMapCsvRow(
                sourceName,
                rowNumber,
                valueAt(values, headers.code()),
                valueAt(values, headers.quality()),
                valueAt(values, headers.difficulty()),
                valueAt(values, headers.playtime()),
                valueAt(values, headers.title()),
                valueAt(values, headers.releaseDate()),
                valueAt(values, headers.players()),
                valueAt(values, headers.creator()),
                valueAt(values, headers.language()),
                valueAt(values, headers.genres()),
                valueAt(values, headers.licence()),
                valueAt(values, headers.sourceUrl()),
                headers.source() == null ? null : valueAt(values, headers.source()),
                headers.unavailable() == null ? null : valueAt(values, headers.unavailable())
        );
    }

    public static boolean isBlankRow(List<String> values) {
        return values == null || values.stream().allMatch(value -> value == null || value.isBlank());
    }

    private static int requiredHeader(String sourceName, Map<String, Integer> headerIndexes, String field) {
        Integer index = optionalHeader(headerIndexes, field);

        if (index == null) {
            throw new IllegalStateException(
                    sourceName + " : 필수 헤더 누락 '" + field + "'"
            );
        }

        return index;
    }

    private static Integer optionalHeader(Map<String, Integer> headerIndexes, String field) {
        return HEADER_ALIASES.get(field).stream()
                .filter(headerIndexes::containsKey)
                .map(headerIndexes::get)
                .findFirst()
                .orElse(null);
    }

    private static String valueAt(List<String> values, int index) {
        if (index >= values.size() || values.get(index) == null) {
            return "";
        }

        return values.get(index);
    }

    // 각 필드가 몇 번째 열에 있는지. source, unavailable은 선택 헤더라 없으면 null
    public record Headers(
            int code,
            int quality,
            int difficulty,
            int playtime,
            int title,
            int releaseDate,
            int players,
            int creator,
            int language,
            int genres,
            int licence,
            int sourceUrl,
            Integer source,
            Integer unavailable
    ) {
    }
}
