package talflix.recommend.domain;

import talflix.activity.repository.MapActivityTime;
import talflix.activity.repository.MapViewSummary;
import talflix.escapemap.domain.type.Genre;

import java.time.Instant;
import java.util.List;

/** 추천 계산에 사용하는 회원 한 명의 활동 기록. */
public record MemberActivity(
        List<MapActivityTime> likes,
        List<MapActivityTime> zzims,
        List<MapActivityTime> downloads,
        List<MapActivityTime> dismisses,
        List<MapViewSummary> views,
        List<KeywordSearch> keywordSearches,
        List<GenreSearch> genreSearches
) {

    public record KeywordSearch(String normalizedKeyword, Instant at) {
    }

    public record GenreSearch(Genre genre, Instant at) {
    }
}
