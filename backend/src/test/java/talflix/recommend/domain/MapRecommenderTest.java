package talflix.recommend.domain;

import org.junit.jupiter.api.Test;
import org.springframework.boot.context.properties.bind.Binder;
import org.springframework.boot.context.properties.source.MapConfigurationPropertySource;
import talflix.activity.repository.MapActivityTime;
import talflix.activity.repository.MapLikeRateCount;
import talflix.activity.repository.MapViewSummary;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.recommend.RecommendProperties;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.HashSet;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class MapRecommenderTest {

    private static final Instant NOW = Instant.parse("2026-11-30T00:00:00Z");

    private final RecommendProperties properties = new Binder(new MapConfigurationPropertySource(Map.of()))
            .bindOrCreate("talflix.recommend", RecommendProperties.class);
    private final MapRecommender recommender = new MapRecommender(properties);

    @Test
    void similarityWeightsSumToOneForSameAttributes() {
        CatalogMap a = map(1, "제작자", Quality.BASIC, Genre.HORROR);
        CatalogMap b = map(2, "제작자", Quality.BASIC, Genre.HORROR);
        MapCatalog catalog = catalog(List.of(a, b, map(3, "x", Quality.BASIC, Genre.JUMP)));

        assertThat(catalog.similarity(a, b)).isCloseTo(1.0, within(1e-9));
    }

    @Test
    void unknownCreatorsAreNotTreatedAsSameCreator() {
        CatalogMap a = map(1, "unknown", Quality.BASIC, Genre.HORROR);
        CatalogMap b = map(2, "unknown", Quality.BASIC, Genre.HORROR);

        assertThat(catalog(List.of(a, b)).similarity(a, b)).isCloseTo(0.85, within(1e-9));
    }

    @Test
    void rareGenreCountsMoreThanCommonGenre() {
        List<CatalogMap> maps = manyMaps();
        CatalogMap mixed = map(1001, "m", Quality.BASIC, Genre.JUMP, Genre.HORROR);
        maps.add(mixed);
        MapCatalog catalog = catalog(maps);

        double withJump = catalog.similarity(mixed, map(1, "c1", Quality.BASIC, Genre.JUMP));
        double withHorror = catalog.similarity(mixed, catalog.find(101L));

        assertThat(withHorror).isGreaterThan(withJump);
    }

    @Test
    void fewDownloadsDoNotBeatManyDownloadsWithHighLikeRate() {
        List<CatalogMap> maps = List.of(
                map(1, "a", Quality.GOOD, Genre.JUMP), map(2, "b", Quality.GOOD, Genre.JUMP),
                map(3, "c", Quality.GOOD, Genre.JUMP));
        MapCatalog catalog = new MapCatalog(maps, List.of(
                new MapLikeRateCount(1L, 2, 2),
                new MapLikeRateCount(2L, 100, 80),
                new MapLikeRateCount(3L, 100, 10)), properties);

        assertThat(catalog.popularity(2L)).isGreaterThan(catalog.popularity(1L));
    }

    @Test
    void recommendsPopularMapsWhenMemberHasNoActivity() {
        List<CatalogMap> maps = manyMaps();
        maps.add(map(2000, "best", Quality.MASTERPIECE, Genre.MAZE));

        assertThat(recommend(maps, new Activity().build())).first().isEqualTo(2000L);
    }

    @Test
    void ranksMapsSimilarToLikedMapsFirst() {
        Activity activity = new Activity();
        for (long id = 101; id <= 105; id++) {
            activity.likes.add(new MapActivityTime(id, NOW));
        }

        List<Long> result = recommend(manyMaps(), activity.build());

        assertThat(result.subList(0, 4)).allMatch(id -> id >= 101 && id < 200);
    }

    @Test
    void oldActivityMattersLessThanRecentActivity() {
        Activity activity = new Activity();
        activity.downloads.add(new MapActivityTime(1L, NOW.minus(Duration.ofDays(720))));
        activity.likes.add(new MapActivityTime(101L, NOW));

        assertThat(recommend(manyMaps(), activity.build()).get(0)).isBetween(101L, 199L);
    }

    @Test
    void excludesMapsMemberAlreadyReactedTo() {
        Activity activity = new Activity();
        activity.likes.add(new MapActivityTime(1L, NOW));
        activity.downloads.add(new MapActivityTime(2L, NOW));
        activity.zzims.add(new MapActivityTime(3L, NOW));
        activity.dismisses.add(new MapActivityTime(4L, NOW));

        assertThat(recommend(manyMaps(), activity.build())).doesNotContain(1L, 2L, 3L, 4L);
    }

    @Test
    void dismissedMapOverridesOtherActivityAndLowersSimilarMaps() {
        Activity activity = new Activity();
        activity.likes.add(new MapActivityTime(101L, NOW));
        activity.dismisses.add(new MapActivityTime(101L, NOW));
        activity.likes.add(new MapActivityTime(1L, NOW));

        assertThat(recommend(manyMaps(), activity.build()).get(0)).isLessThan(101L);
    }

    @Test
    void genreSearchesAreUsedAsTaste() {
        Activity genre = new Activity();
        genre.genreSearches.add(new MemberActivity.GenreSearch(Genre.HORROR, NOW));
        Activity keyword = new Activity();
        keyword.keywordSearches.add(new MemberActivity.KeywordSearch("공포탈출맵", NOW));

        assertThat(recommend(manyMaps(), genre.build()).get(0)).isBetween(101L, 199L);
        assertThat(recommend(manyMaps(), keyword.build())).isEqualTo(recommend(manyMaps(), genre.build()));
    }

    @Test
    void repeatedlyViewedMapWithoutReactionIsLowered() {
        List<CatalogMap> maps = manyMaps();
        maps.add(map(2000, "best", Quality.MASTERPIECE, Genre.MAZE));
        maps.add(map(2001, "second", Quality.EXCELLENT, Genre.MAZE));
        Activity activity = new Activity();
        activity.views.add(new MapViewSummary(2000L, NOW.minus(Duration.ofDays(13)), 3, 3));

        List<Long> result = recommend(maps, activity.build());

        assertThat(result.indexOf(2001L)).isNotNegative();
        assertThat(result.indexOf(2001L)).isLessThan(
                result.contains(2000L) ? result.indexOf(2000L) : Integer.MAX_VALUE);
    }

    @Test
    void limitsCreatorsAndPrimaryGenres() {
        List<CatalogMap> maps = new ArrayList<>();
        for (int i = 1; i <= 40; i++) {
            maps.add(map(i, i <= 10 ? "one" : "c" + i, Quality.MASTERPIECE, Genre.JUMP));
        }
        for (int i = 41; i <= 80; i++) {
            maps.add(map(i, "c" + i, Quality.STANDARD, i % 2 == 0 ? Genre.MAZE : Genre.STORY));
        }

        List<Long> shown = recommend(maps, new Activity().build()).subList(0, 20);

        assertThat(shown.stream().filter(id -> id <= 10)).hasSizeLessThanOrEqualTo(2);
        assertThat(shown.stream().filter(id -> id <= 40)).hasSize(10);
    }

    @Test
    void relaxesLimitsToFillTwentyMaps() {
        List<CatalogMap> maps = new ArrayList<>();
        for (int i = 1; i <= 30; i++) {
            maps.add(map(i, "one", Quality.BASIC, Genre.JUMP));
        }

        List<Long> result = recommend(maps, new Activity().build());

        assertThat(result).hasSize(25);
        assertThat(new HashSet<>(result)).hasSize(25);
    }

    @Test
    void returnsAllCandidatesWhenFewerThanRequested() {
        List<CatalogMap> maps = List.of(
                map(1, "a", Quality.BASIC, Genre.JUMP), map(2, "b", Quality.GOOD, Genre.MAZE));

        assertThat(recommend(maps, new Activity().build())).containsExactlyInAnyOrder(1L, 2L);
        assertThat(recommend(List.of(), new Activity().build())).isEmpty();
    }

    @Test
    void includesFourDiscoveriesOutsideTasteAndKeepsThemForSameSeed() {
        List<CatalogMap> maps = manyMaps();
        for (int i = 3001; i <= 3040; i++) {
            maps.add(map(i, "d" + i, Quality.GOOD, i % 2 == 0 ? Genre.MAZE : Genre.STORY));
        }
        Activity activity = new Activity();
        for (long id = 101; id <= 108; id++) {
            activity.likes.add(new MapActivityTime(id, NOW));
        }
        MapCatalog catalog = catalog(maps);

        List<Long> first = recommender.recommend(catalog, activity.build(), NOW, 1);
        List<Long> again = recommender.recommend(catalog, activity.build(), NOW, 1);
        List<Long> nextDay = recommender.recommend(catalog, activity.build(), NOW, 2);

        assertThat(again).isEqualTo(first);
        assertThat(nextDay).isNotEqualTo(first);
        assertThat(List.of(first.get(4), first.get(9), first.get(14), first.get(19)))
                .allMatch(id -> id > 3000);
    }

    @Test
    void ignoresActivityOfDeletedMaps() {
        Activity activity = new Activity();
        activity.likes.add(new MapActivityTime(99999L, NOW));
        activity.dismisses.add(new MapActivityTime(99998L, NOW));

        assertThat(recommend(manyMaps(), activity.build()))
                .isEqualTo(recommend(manyMaps(), new Activity().build()));
    }

    private List<Long> recommend(List<CatalogMap> maps, MemberActivity activity) {
        return recommender.recommend(catalog(maps), activity, NOW, 1);
    }

    private MapCatalog catalog(List<CatalogMap> maps) {
        return new MapCatalog(maps, List.of(), properties);
    }

    /** 점프맵 100개(1~100)와 공포맵 30개(101~130). */
    private static List<CatalogMap> manyMaps() {
        List<CatalogMap> maps = new ArrayList<>();
        for (int i = 1; i <= 100; i++) {
            maps.add(map(i, "c" + i, Quality.BASIC, Genre.JUMP));
        }
        for (int i = 101; i <= 130; i++) {
            maps.add(map(i, "c" + i, Quality.BASIC, Genre.HORROR));
        }
        return maps;
    }

    private static CatalogMap map(long id, String creator, Quality quality, Genre... genres) {
        return new CatalogMap(id, "title" + id, creator, quality, Difficulty.NORMAL,
                Playtime.TIME_10M, Language.KOREA, List.of(genres));
    }

    private static class Activity {
        private final List<MapActivityTime> likes = new ArrayList<>();
        private final List<MapActivityTime> zzims = new ArrayList<>();
        private final List<MapActivityTime> downloads = new ArrayList<>();
        private final List<MapActivityTime> dismisses = new ArrayList<>();
        private final List<MapViewSummary> views = new ArrayList<>();
        private final List<MemberActivity.KeywordSearch> keywordSearches = new ArrayList<>();
        private final List<MemberActivity.GenreSearch> genreSearches = new ArrayList<>();

        private MemberActivity build() {
            return new MemberActivity(
                    likes, zzims, downloads, dismisses, views, keywordSearches, genreSearches);
        }
    }
}
