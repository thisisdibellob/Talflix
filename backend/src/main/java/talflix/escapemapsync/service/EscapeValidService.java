package talflix.escapemapsync.service;

import org.springframework.stereotype.Service;
import talflix.escapemapsync.domain.EscapeMapRow;
import talflix.escapemapsync.domain.EscapeMapSeed;
import talflix.escapemapsync.domain.EscapeMapValidationResult;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.domain.type.Source;

import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeFormatterBuilder;
import java.time.format.DateTimeParseException;
import java.time.temporal.ChronoField;
import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@Service
public class EscapeValidService {

    private static final String UNKNOWN_CREATOR = "Unknown";

    private static final Map<String, Difficulty> DIFFICULTY_ALIASES = Map.of(
            "쉬움", Difficulty.EASY,
            "보통", Difficulty.NORMAL,
            "어려움", Difficulty.HARD
    );

    private static final Map<String, Language> LANGUAGE_ALIASES = Map.of(
            "한국어", Language.KOREA,
            "영어", Language.ENGLISH,
            "스페인어", Language.SPAIN
    );

    private static final Map<String, Quality> QUALITY_ALIASES = Map.of(
            "MASTER", Quality.MASTERPIECE,
            "MASTERPIECE", Quality.MASTERPIECE
    );

    private static final Map<String, Playtime> PLAYTIME_ALIASES = Map.ofEntries(
            Map.entry("5M", Playtime.TIME_5M),
            Map.entry("10M", Playtime.TIME_10M),
            Map.entry("15M", Playtime.TIME_15M),
            Map.entry("20M", Playtime.TIME_20M),
            Map.entry("30M", Playtime.TIME_30M),
            Map.entry("40M", Playtime.TIME_40M),
            Map.entry("1H", Playtime.TIME_1H),
            Map.entry("1H30M", Playtime.TIME_1H30M),
            Map.entry("2H", Playtime.TIME_2H),
            Map.entry("3H", Playtime.TIME_3H)
    );

    private static final Map<String, Genre> GENRE_ALIASES = Map.ofEntries(
            Map.entry("점프", Genre.JUMP),
            Map.entry("미로", Genre.MAZE),
            Map.entry("플랫포머", Genre.PLATFORMER),
            Map.entry("스토리", Genre.STORY),
            Map.entry("퍼즐", Genre.PUZZLE),
            Map.entry("액션", Genre.ACTION),
            Map.entry("모험", Genre.ADVENTURE),
            Map.entry("어드벤쳐", Genre.ADVENTURE),
            Map.entry("드로퍼", Genre.DROPPER),
            Map.entry("생존", Genre.SURVIVAL),
            Map.entry("공포", Genre.HORROR),
            Map.entry("멀티", Genre.MULTI),
            Map.entry("협동", Genre.MULTI),
            Map.entry("오픈월드", Genre.OPENWORLD)
    );

    private static final DateTimeFormatter SHORT_DOTTED_DATE = new DateTimeFormatterBuilder()
            .appendValueReduced(ChronoField.YEAR, 2, 2, 2000)
            .appendLiteral('.')
            .appendPattern("MM.dd")
            .toFormatter()
            .withResolverStyle(java.time.format.ResolverStyle.STRICT);

    private static final List<DateTimeFormatter> DATE_FORMATTERS = List.of(
            DateTimeFormatter.ISO_LOCAL_DATE,
            DateTimeFormatter.ofPattern("uuuu.MM.dd"),
            SHORT_DOTTED_DATE
    );

    public EscapeMapValidationResult validate(EscapeMapRow row) {
        if (isUnavailable(row.unavailable())) {
            return EscapeMapValidationResult.unavailable(trimToNull(row.code()));
        }

        List<String> errors = new ArrayList<>();

        String code = validateCode(row.code(), errors);
        Quality quality = parseRequiredEnum("quality", row.quality(), Quality.class, QUALITY_ALIASES, errors);
        Difficulty difficulty = parseRequiredEnum(
                "difficulty",
                row.difficulty(),
                Difficulty.class,
                DIFFICULTY_ALIASES,
                errors
        );
        Playtime playtime = parseRequiredEnum(
                "playtime",
                row.playtime(),
                Playtime.class,
                PLAYTIME_ALIASES,
                errors
        );
        String title = requiredText("title", row.title(), errors);
        LocalDate releaseDate = parseDate(row.releaseDate(), errors);
        Integer players = parsePlayers(row.players(), errors);
        String creator = normalizeCreator(row.creator());
        Language language = parseRequiredEnum(
                "language",
                row.language(),
                Language.class,
                LANGUAGE_ALIASES,
                errors
        );
        List<Genre> genres = parseGenres(row.genres(), errors);
        Licence licence = parseLicence(row.licence(), errors);
        String sourceUrl = trimToNull(row.sourceUrl());
        Source source = parseOptionalEnum("source", row.source(), Source.class, Map.of(), errors);

        if (!errors.isEmpty()) {
            return EscapeMapValidationResult.invalid(errors);
        }

        return EscapeMapValidationResult.valid(new EscapeMapSeed(
                row.sourceFile(),
                row.rowNumber(),
                code,
                quality,
                difficulty,
                playtime,
                title,
                releaseDate,
                players,
                creator,
                language,
                genres,
                licence,
                sourceUrl,
                source
        ));
    }

    private boolean isUnavailable(String value) {
        String normalized = trimToNull(value);
        return normalized != null && Boolean.parseBoolean(normalized);
    }

    private String validateCode(String value, List<String> errors) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            errors.add("code 값이 비어 있음");
            return null;
        }

        if (!normalized.matches("\\d{6}")) {
            errors.add("code는 숫자 6자리여야 함: '" + normalized + "'");
            return null;
        }

        return normalized;
    }

    private String requiredText(String field, String value, List<String> errors) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            errors.add(field + " 값이 비어 있음");
        }

        return normalized;
    }

    private String normalizeCreator(String value) {
        String normalized = trimToNull(value);
        return normalized == null ? UNKNOWN_CREATOR : normalized;
    }

    private Integer parsePlayers(String value, List<String> errors) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            errors.add("players 값이 비어 있음");
            return null;
        }

        try {
            int players = Integer.parseInt(normalized);

            if (players < 0) {
                errors.add("players는 0 이상이어야 함: '" + normalized + "'");
                return null;
            }

            return players;
        } catch (NumberFormatException exception) {
            errors.add("players는 정수여야 함: '" + normalized + "'");
            return null;
        }
    }

    private LocalDate parseDate(String value, List<String> errors) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            return null;
        }

        String candidate = normalized.endsWith(".")
                ? normalized.substring(0, normalized.length() - 1)
                : normalized;

        for (DateTimeFormatter formatter : DATE_FORMATTERS) {
            try {
                return LocalDate.parse(candidate, formatter);
            } catch (DateTimeParseException ignored) {
                // 다음 지원 형식으로 다시 시도한다.
            }
        }

        errors.add("releaseDate 형식 오류(yyyy-MM-dd, yyyy.MM.dd, yy.MM.dd, yy.MM.dd. 지원): '"
                + normalized + "'");
        return null;
    }

    private List<Genre> parseGenres(String value, List<String> errors) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            errors.add("genres 값이 비어 있음");
            return List.of();
        }

        Set<Genre> genres = new LinkedHashSet<>();

        for (String rawGenre : normalized.split("[,|]")) {
            String genreValue = trimToNull(rawGenre);

            if (genreValue == null) {
                continue;
            }

            Genre genre = parseEnumValue(genreValue, Genre.class, GENRE_ALIASES);

            if (genre == null) {
                errors.add("genres에 지원하지 않는 값이 있음: '" + genreValue + "'");
                continue;
            }

            genres.add(genre);
        }

        if (genres.isEmpty() && errors.stream().noneMatch(error -> error.startsWith("genres"))) {
            errors.add("genres 값이 비어 있음");
        }

        return List.copyOf(genres);
    }

    private Licence parseLicence(String value, List<String> errors) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            return Licence.RIGHT_RESERVED;
        }

        Licence parsed = parseEnumValue(normalized, Licence.class, Map.of());

        if (parsed == null) {
            errors.add("licence에 지원하지 않는 값이 있음: '" + normalized + "'");
        }

        return parsed;
    }

    private <E extends Enum<E>> E parseRequiredEnum(
            String field,
            String value,
            Class<E> enumType,
            Map<String, E> aliases,
            List<String> errors
    ) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            errors.add(field + " 값이 비어 있음");
            return null;
        }

        E parsed = parseEnumValue(normalized, enumType, aliases);

        if (parsed == null) {
            errors.add(field + "에 지원하지 않는 값이 있음: '" + normalized + "'");
        }

        return parsed;
    }

    private <E extends Enum<E>> E parseOptionalEnum(
            String field,
            String value,
            Class<E> enumType,
            Map<String, E> aliases,
            List<String> errors
    ) {
        String normalized = trimToNull(value);

        if (normalized == null) {
            return null;
        }

        E parsed = parseEnumValue(normalized, enumType, aliases);

        if (parsed == null) {
            errors.add(field + "에 지원하지 않는 값이 있음: '" + normalized + "'");
        }

        return parsed;
    }

    private <E extends Enum<E>> E parseEnumValue(
            String value,
            Class<E> enumType,
            Map<String, E> aliases
    ) {
        String key = normalizeKey(value);
        E alias = aliases.get(key);

        if (alias != null) {
            return alias;
        }

        try {
            return Enum.valueOf(enumType, key);
        } catch (IllegalArgumentException exception) {
            return null;
        }
    }

    private String normalizeKey(String value) {
        return value.trim()
                .toUpperCase(Locale.ROOT)
                .replace(" ", "")
                .replace('-', '_');
    }

    private String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }

        return value.trim();
    }
}
