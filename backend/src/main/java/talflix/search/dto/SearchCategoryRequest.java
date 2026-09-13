package talflix.search.dto;

import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.search.domain.SearchOrigin;

import java.util.List;

public record SearchCategoryRequest(
        Quality quality,
        Difficulty difficulty,
        Playtime playtime,
        SearchOrigin origin,
        List<Genre> genres
) {
    public SearchCategoryRequest {
        genres = genres == null
                ? List.of()
                : genres.stream().distinct().toList();
    }

    public boolean hasNoCondition() {
        return quality == null
                && difficulty == null
                && playtime == null
                && origin == null
                && genres.isEmpty();
    }
}
