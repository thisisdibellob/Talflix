package talflix.recommend.domain;

import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Quality;
import talflix.recommend.RecommendProperties;

import java.time.Instant;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Collection;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.HashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.SplittableRandom;
import java.util.function.Predicate;
import java.util.function.ToDoubleFunction;
import java.util.stream.Collectors;

/**
 * 회원이 반응한 맵과 비슷한 맵을 찾아 추천 순서를 정한다.
 *
 * <p>점수 = 확신도 × 취향 + (1 - 확신도) × 인기. 기록이 적을수록 확신도가 낮아 인기작이 더 섞인다.
 */
public class MapRecommender {

    private final RecommendProperties properties;

    public MapRecommender(RecommendProperties properties) {
        this.properties = properties;
    }

    /**
     * 추천 순서대로 맵 id를 반환한다. 앞쪽이 화면에 보일 맵이고, 뒤쪽은 예비 맵이다.
     *
     * @param seed 새로운 발견 맵을 고르는 기준. 같은 값이면 같은 맵을 고른다.
     */
    public List<Long> recommend(MapCatalog catalog, MemberActivity activity, Instant now, long seed) {
        MemberTaste taste = MemberTaste.of(activity, catalog, properties, now);
        List<CatalogMap> candidates = catalog.maps().stream()
                .filter(map -> !taste.excluded().contains(map.id()))
                .toList();

        List<CatalogMap> ranked = rank(catalog, taste, candidates);
        return select(catalog, taste, ranked, seed);
    }

    private List<CatalogMap> rank(MapCatalog catalog, MemberTaste taste, List<CatalogMap> candidates) {
        RecommendProperties.Score config = properties.score();
        Map<Long, Double> tasteScores = normalize(candidates, map -> tasteScore(catalog, taste, map));
        Map<Long, Double> popularityScores = normalize(candidates, map -> catalog.popularity(map.id()));
        double total = taste.totalWeight();
        double confidence = total == 0
                ? 0
                : Math.min(config.maxConfidence(), total / (total + config.confidencePrior()));

        Map<Long, Double> scores = new HashMap<>();
        for (CatalogMap map : candidates) {
            double score = confidence * tasteScores.get(map.id())
                    + (1 - confidence) * popularityScores.get(map.id());
            if (taste.ignored().contains(map.id())) {
                score *= config.ignoredViewFactor();
            }
            scores.put(map.id(), score);
        }

        return candidates.stream()
                .sorted(Comparator
                        .comparingDouble((CatalogMap map) -> scores.get(map.id())).reversed()
                        .thenComparing(CatalogMap::id))
                .toList();
    }

    /** 좋아한 맵과의 (좋아한 정도 × 유사도) 상위 몇 개의 평균에서, 관심없음 맵과 비슷한 만큼 뺀다. */
    private double tasteScore(MapCatalog catalog, MemberTaste taste, CatalogMap map) {
        double maxWeight = properties.signal().likeWeight();
        double[] matches = new double[taste.liked().size() + taste.likedGenres().size()];
        int count = 0;

        for (Map.Entry<Long, Double> entry : taste.liked().entrySet()) {
            // 조회만 한 맵은 후보에 남으므로, 자기 자신과 비교해 점수를 얻지 않도록 한다.
            if (!entry.getKey().equals(map.id())) {
                matches[count++] = entry.getValue() / maxWeight
                        * catalog.similarity(catalog.find(entry.getKey()), map);
            }
        }
        for (Map.Entry<Genre, Double> entry : taste.likedGenres().entrySet()) {
            matches[count++] = entry.getValue() / maxWeight * catalog.genreSimilarity(
                    catalog.genreVector(List.of(entry.getKey())), catalog.genreVector(map.id()));
        }

        Arrays.sort(matches, 0, count);
        int nearest = Math.min(properties.score().nearestCount(), count);
        double sum = 0;
        for (int i = count - nearest; i < count; i++) {
            sum += matches[i];
        }
        double liked = nearest == 0 ? 0 : sum / nearest;

        double disliked = 0;
        for (Map.Entry<Long, Double> entry : taste.disliked().entrySet()) {
            disliked = Math.max(disliked, entry.getValue() / maxWeight
                    * catalog.similarity(catalog.find(entry.getKey()), map));
        }
        return liked - properties.score().dismissPenalty() * disliked;
    }

    private List<Long> select(MapCatalog catalog, MemberTaste taste, List<CatalogMap> ranked, long seed) {
        RecommendProperties.Selection config = properties.selection();
        int rankedCount = Math.max(0, config.size() - config.discoveryCount());
        Picker picker = new Picker(config);

        List<CatalogMap> top = picker.pick(ranked, rankedCount);
        List<CatalogMap> discoveries = picker.pick(
                discoveryPool(catalog, taste, ranked, seed), config.discoveryCount());
        List<CatalogMap> result = interleave(top, discoveries);

        // 발견할 맵이나 제한을 지키는 맵이 부족하면, 다음 순위로 채우고 그래도 부족하면 제한을 푼다.
        result.addAll(picker.pick(ranked, config.size() - result.size()));
        result.addAll(picker.pickWithoutLimit(
                ranked, config.size() + config.reserveCount() - result.size()));

        return result.stream().map(CatalogMap::id).toList();
    }

    /** 취향 장르가 없는 고품질 맵을 시드에 따라 섞은 목록. */
    private List<CatalogMap> discoveryPool(
            MapCatalog catalog, MemberTaste taste, List<CatalogMap> ranked, long seed
    ) {
        Set<Genre> tasteGenres = tasteGenres(catalog, taste);
        return ranked.stream()
                .filter(map -> map.quality().compareTo(Quality.GOOD) >= 0)
                .filter(map -> !taste.ignored().contains(map.id()))
                .filter(map -> map.genres().stream().noneMatch(tasteGenres::contains))
                // 맵마다 따로 뽑은 값으로 정렬해서, 후보가 조금 바뀌어도 나머지 순서는 유지된다.
                .sorted(Comparator.comparingLong(map ->
                        new SplittableRandom(seed ^ (map.id() * 0x9E3779B97F4A7C15L)).nextLong()))
                .toList();
    }

    private Set<Genre> tasteGenres(MapCatalog catalog, MemberTaste taste) {
        Map<Genre, Double> totals = new EnumMap<>(Genre.class);
        taste.liked().forEach((mapId, weight) -> {
            List<Genre> genres = catalog.find(mapId).genres();
            for (int i = 0; i < genres.size(); i++) {
                double position = i == 0 ? 1.0 : properties.similarity().subGenreWeight();
                totals.merge(genres.get(i), weight * position, Double::sum);
            }
        });
        taste.likedGenres().forEach((genre, weight) -> totals.merge(genre, weight, Double::sum));

        return totals.entrySet().stream()
                .sorted(Map.Entry.<Genre, Double>comparingByValue().reversed())
                .limit(properties.selection().tasteGenreCount())
                .map(Map.Entry::getKey)
                .collect(Collectors.toSet());
    }

    /** 발견 맵이 줄 끝에 몰리지 않도록 점수순 맵 사이에 고르게 끼워 넣는다. */
    private static List<CatalogMap> interleave(List<CatalogMap> top, List<CatalogMap> discoveries) {
        List<CatalogMap> result = new ArrayList<>(top.size() + discoveries.size());
        int interval = discoveries.isEmpty()
                ? Integer.MAX_VALUE
                : Math.max(1, top.size() / discoveries.size());
        int next = 0;
        for (int i = 0; i < top.size(); i++) {
            result.add(top.get(i));
            if ((i + 1) % interval == 0 && next < discoveries.size()) {
                result.add(discoveries.get(next++));
            }
        }
        result.addAll(discoveries.subList(next, discoveries.size()));
        return result;
    }

    private static Map<Long, Double> normalize(
            Collection<CatalogMap> maps,
            ToDoubleFunction<CatalogMap> scorer
    ) {
        Map<Long, Double> scores = new HashMap<>();
        maps.forEach(map -> scores.put(map.id(), scorer.applyAsDouble(map)));
        double min = scores.values().stream().mapToDouble(Double::doubleValue).min().orElse(0);
        double max = scores.values().stream().mapToDouble(Double::doubleValue).max().orElse(0);
        scores.replaceAll((id, score) -> max == min ? 0 : (score - min) / (max - min));
        return scores;
    }

    /** 이미 고른 맵과 제작자·장르별 개수를 기억하면서 맵을 고른다. */
    private static class Picker {

        private final RecommendProperties.Selection config;
        private final Set<Long> picked = new HashSet<>();
        private final Map<String, Integer> creatorCounts = new HashMap<>();
        private final Map<Genre, Integer> genreCounts = new EnumMap<>(Genre.class);

        private Picker(RecommendProperties.Selection config) {
            this.config = config;
        }

        private List<CatalogMap> pick(List<CatalogMap> source, int count) {
            return pick(source, count, this::isWithinLimit);
        }

        private List<CatalogMap> pickWithoutLimit(List<CatalogMap> source, int count) {
            return pick(source, count, map -> true);
        }

        private List<CatalogMap> pick(List<CatalogMap> source, int count, Predicate<CatalogMap> condition) {
            List<CatalogMap> result = new ArrayList<>();
            for (CatalogMap map : source) {
                if (result.size() >= count) {
                    break;
                }
                if (!picked.contains(map.id()) && condition.test(map)) {
                    result.add(map);
                    add(map);
                }
            }
            return result;
        }

        private boolean isWithinLimit(CatalogMap map) {
            boolean creatorAllowed = !map.hasKnownCreator()
                    || creatorCounts.getOrDefault(map.normalizedCreator(), 0) < config.maxPerCreator();
            boolean genreAllowed = map.primaryGenre() == null
                    || genreCounts.getOrDefault(map.primaryGenre(), 0) < config.maxPerPrimaryGenre();
            return creatorAllowed && genreAllowed;
        }

        private void add(CatalogMap map) {
            picked.add(map.id());
            creatorCounts.merge(map.normalizedCreator(), 1, Integer::sum);
            if (map.primaryGenre() != null) {
                genreCounts.merge(map.primaryGenre(), 1, Integer::sum);
            }
        }
    }
}
