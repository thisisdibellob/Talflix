package talflix.csvupload.service;

import org.junit.jupiter.api.Test;
import talflix.csvupload.domain.EscapeMapCsvRow;
import talflix.csvupload.domain.EscapeMapValidationResult;
import talflix.csvupload.service.EscapeValidService;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class EscapeValidServiceTest {

    private final EscapeValidService validService = new EscapeValidService();

    @Test
    void convertsNumbersStyleValuesAndUsesUnknownForBlankCreator() {
        EscapeMapCsvRow row = new EscapeMapCsvRow(
                "maps.csv",
                2,
                "001001",
                "basic",
                "쉬움",
                "15m",
                "운명의 모험",
                "14.07.03",
                "0",
                " ",
                "한국어",
                "점프, 모험, 플랫포머",
                "BLANK",
                "URL 형식이 아니어도 비어 있지 않으면 허용",
                "",
                "FALSE"
        );

        EscapeMapValidationResult result = validService.validate(row);

        assertThat(result.isValid()).isTrue();
        assertThat(result.errors()).isEmpty();
        assertThat(result.seed().quality()).isEqualTo(Quality.BASIC);
        assertThat(result.seed().difficulty()).isEqualTo(Difficulty.EASY);
        assertThat(result.seed().playtime()).isEqualTo(Playtime.TIME_15M);
        assertThat(result.seed().releaseDate()).isEqualTo(LocalDate.of(2014, 7, 3));
        assertThat(result.seed().creator()).isEqualTo("Unknown");
        assertThat(result.seed().language()).isEqualTo(Language.KOREA);
        assertThat(result.seed().genres()).containsExactly(
                Genre.JUMP,
                Genre.ADVENTURE,
                Genre.PLATFORMER
        );
        assertThat(result.seed().licence()).isEqualTo(Licence.BLANK);
        assertThat(result.seed().sourceUrl()).isEqualTo("URL 형식이 아니어도 비어 있지 않으면 허용");
    }

    @Test
    void acceptsShortDateWithTrailingDot() {
        EscapeMapCsvRow row = new EscapeMapCsvRow(
                "maps.csv",
                2,
                "001001",
                "basic",
                "쉬움",
                "15m",
                "운명의 모험",
                "26.02.22.",
                "0",
                "제작자",
                "한국어",
                "점프",
                "BLANK",
                "https://example.com",
                "",
                "FALSE"
        );

        EscapeMapValidationResult result = validService.validate(row);

        assertThat(result.isValid()).isTrue();
        assertThat(result.seed().releaseDate()).isEqualTo(LocalDate.of(2026, 2, 22));
    }

    @Test
    void excludesUnavailableRowWithoutRunningOtherValidation() {
        EscapeMapCsvRow row = new EscapeMapCsvRow(
                "maps.csv",
                2,
                "001001",
                "unknown-quality",
                "매우 어려움",
                "25m",
                "",
                "2026/01/01",
                "-1",
                "creator",
                "존재하지않는언어",
                "알 수 없는 장르",
                "unknown-licence",
                " ",
                "",
                "TRUE"
        );

        EscapeMapValidationResult result = validService.validate(row);

        assertThat(result.isValid()).isFalse();
        assertThat(result.seed()).isNull();
        assertThat(result.errors()).containsExactly("이용불가로 제외됨");
    }

    @Test
    void reportsAllInvalidFieldsButAllowsBlankSourceUrl() {
        EscapeMapCsvRow row = new EscapeMapCsvRow(
                "invalid.csv",
                3,
                "1001",
                "unknown-quality",
                "매우 어려움",
                "25m",
                "",
                "2026/01/01",
                "-1",
                "creator",
                "한국어",
                "알 수 없는 장르",
                "unknown-licence",
                " ",
                "",
                "FALSE"
        );

        EscapeMapValidationResult result = validService.validate(row);

        assertThat(result.isValid()).isFalse();
        assertThat(result.seed()).isNull();
        assertThat(result.errors()).contains(
                "code는 숫자 6자리여야 함: '1001'",
                "quality에 지원하지 않는 값이 있음: 'unknown-quality'",
                "difficulty에 지원하지 않는 값이 있음: '매우 어려움'",
                "playtime에 지원하지 않는 값이 있음: '25m'",
                "title 값이 비어 있음",
                "releaseDate 형식 오류(yyyy-MM-dd, yyyy.MM.dd, yy.MM.dd, yy.MM.dd. 지원): '2026/01/01'",
                "players는 0 이상이어야 함: '-1'",
                "genres에 지원하지 않는 값이 있음: '알 수 없는 장르'",
                "licence에 지원하지 않는 값이 있음: 'unknown-licence'"
        );
        assertThat(result.errors()).doesNotContain("sourceUrl 값이 비어 있음");
    }
}
