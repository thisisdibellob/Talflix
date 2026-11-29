package talflix.recommend.domain;

import talflix.activity.repository.MapActivityTime;
import talflix.activity.repository.MapViewSummary;
import talflix.escapemap.domain.type.Genre;
import talflix.recommend.RecommendProperties;

import java.time.Duration;
import java.time.Instant;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;

/**
 * 회원의 활동 기록을 점수로 바꾼 결과.
 *
 * @param liked      맵별 좋아한 정도. 한 맵에 행동이 여러 개면 가장 큰 값 하나다.
 * @param likedGenres 장르 검색으로 알게 된 장르별 좋아한 정도
 * @param disliked   관심없음으로 표시한 맵별 싫어한 정도(양수)
 * @param excluded   추천하지 않을 맵 id (이미 좋아요, 찜, 다운로드, 관심없음)
 * @param ignored    최근에 여러 번 봤지만 반응하지 않은 맵 id
 */
record MemberTaste(
        Map<Long, Double> liked,
        Map<Genre, Double> likedGenres,
        Map<Long, Double> disliked,
        Set<Long> excluded,
        Set<Long> ignored
) {

    static MemberTaste of(
            MemberActivity activity,
            MapCatalog catalog,
            RecommendProperties properties,
            Instant now
    ) {
        RecommendProperties.Signal signal = properties.signal();
        Map<Long, Double> liked = new HashMap<>();
        Map<Genre, Double> likedGenres = new EnumMap<>(Genre.class);
        Map<Long, Double> disliked = new HashMap<>();

        addAll(liked, activity.likes(), signal.likeWeight(), signal.likeHalfLifeDays(), now);
        addAll(liked, activity.downloads(), signal.downloadWeight(), signal.downloadHalfLifeDays(), now);
        addAll(liked, activity.zzims(), signal.zzimWeight(), signal.zzimHalfLifeDays(), now);
        addAll(disliked, activity.dismisses(), signal.dismissWeight(), signal.dismissHalfLifeDays(), now);

        for (MapViewSummary view : activity.views()) {
            double weight = view.count() >= 2 ? signal.repeatedViewWeight() : signal.viewWeight();
            liked.merge(view.mapId(),
                    decay(weight, signal.viewHalfLifeDays(), view.lastViewedAt(), now), Math::max);
        }
        for (MemberActivity.GenreSearch search : activity.genreSearches()) {
            likedGenres.merge(search.genre(),
                    decay(signal.searchWeight(), signal.searchHalfLifeDays(), search.at(), now), Math::max);
        }
        for (MemberActivity.KeywordSearch search : activity.keywordSearches()) {
            addKeyword(liked, likedGenres, search, catalog, signal, now);
        }

        // 관심없음이 다른 행동보다 우선한다.
        liked.keySet().removeAll(disliked.keySet());
        // 삭제된 맵의 기록은 사용하지 않는다.
        liked.keySet().removeIf(mapId -> catalog.find(mapId) == null);
        disliked.keySet().removeIf(mapId -> catalog.find(mapId) == null);

        Set<Long> excluded = new HashSet<>();
        for (List<MapActivityTime> rows : List.of(
                activity.likes(), activity.downloads(), activity.zzims(), activity.dismisses())) {
            rows.forEach(row -> excluded.add(row.mapId()));
        }

        Set<Long> ignored = new HashSet<>();
        activity.views().stream()
                .filter(view -> view.recentCount() >= properties.score().ignoredViewCount())
                .forEach(view -> ignored.add(view.mapId()));

        return new MemberTaste(liked, likedGenres, disliked, excluded, ignored);
    }

    /** 취향을 얼마나 알고 있는지 나타내는, 좋아한 정도의 합. */
    double totalWeight() {
        return liked.values().stream().mapToDouble(Double::doubleValue).sum()
                + likedGenres.values().stream().mapToDouble(Double::doubleValue).sum();
    }

    private static void addKeyword(
            Map<Long, Double> liked,
            Map<Genre, Double> likedGenres,
            MemberActivity.KeywordSearch search,
            MapCatalog catalog,
            RecommendProperties.Signal signal,
            Instant now
    ) {
        String keyword = search.normalizedKeyword();
        double weight = decay(signal.searchWeight(), signal.searchHalfLifeDays(), search.at(), now);

        var genre = GenreKeyword.find(keyword);
        if (genre.isPresent()) {
            likedGenres.merge(genre.get(), weight, Math::max);
            return;
        }

        List<CatalogMap> matches = catalog.maps().stream()
                .filter(map -> map.normalizedTitle().contains(keyword)
                        || map.normalizedCreator().contains(keyword))
                .toList();
        // 결과가 많은 검색어는 무엇을 찾았는지 알 수 없어서 사용하지 않는다.
        if (matches.isEmpty() || matches.size() > signal.searchMaxMatches()) {
            return;
        }
        matches.forEach(map -> liked.merge(map.id(), weight / matches.size(), Math::max));
    }

    private static void addAll(
            Map<Long, Double> target,
            List<MapActivityTime> rows,
            double weight,
            double halfLifeDays,
            Instant now
    ) {
        rows.forEach(row -> target.merge(
                row.mapId(), decay(weight, halfLifeDays, row.at(), now), Math::max));
    }

    private static double decay(double weight, double halfLifeDays, Instant at, Instant now) {
        double days = Math.max(0, Duration.between(at, now).toMillis() / 86_400_000.0);
        return weight * Math.pow(0.5, days / halfLifeDays);
    }
}
