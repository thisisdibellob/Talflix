package talflix.recommend.domain;

import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;

import java.util.List;
import java.util.Objects;

/** 추천 계산에 필요한 맵 속성. 엔티티와 달리 메모리에 오래 보관할 수 있다. */
public record CatalogMap(
        Long id,
        String normalizedTitle,
        String normalizedCreator,
        Quality quality,
        Difficulty difficulty,
        Playtime playtime,
        Language language,
        List<Genre> genres
) {

    /** 제작자를 알 수 없는 맵의 제작자 값 (EscapeValidService 참고). */
    private static final String UNKNOWN_CREATOR = "unknown";

    public static CatalogMap from(EscapeMap map) {
        return new CatalogMap(
                map.getId(),
                map.getNormalizedTitle(),
                map.getNormalizedCreator(),
                map.getQuality(),
                map.getDifficulty(),
                map.getPlaytime(),
                map.getLanguage(),
                map.getGenres().stream().filter(Objects::nonNull).toList()
        );
    }

    public boolean hasKnownCreator() {
        return !normalizedCreator.isEmpty() && !UNKNOWN_CREATOR.equals(normalizedCreator);
    }

    public boolean hasSameCreator(CatalogMap other) {
        return hasKnownCreator() && normalizedCreator.equals(other.normalizedCreator);
    }

    public Genre primaryGenre() {
        return genres.isEmpty() ? null : genres.get(0);
    }
}
