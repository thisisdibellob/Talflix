package talflix.recommend.domain;

import talflix.activity.repository.MapLikeRateCount;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.recommend.RecommendProperties;

import java.util.Collection;
import java.util.EnumMap;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;

/** 전체 맵과, 맵에서 미리 계산해 둔 장르 벡터와 인기 점수. 만든 뒤에는 바뀌지 않는다. */
public class MapCatalog {

    private static final double MIN_GENRE_RARITY = 0.1;

    private final RecommendProperties.Similarity weights;
    private final Map<Long, CatalogMap> mapById = new HashMap<>();
    private final List<CatalogMap> maps;
    private final Map<Genre, Double> rarity = new EnumMap<>(Genre.class);
    private final Map<Long, double[]> genreVectors = new HashMap<>();
    private final Map<Long, Double> popularity = new HashMap<>();

    public MapCatalog(
            List<CatalogMap> maps,
            List<MapLikeRateCount> likeRates,
            RecommendProperties properties
    ) {
        this.maps = List.copyOf(maps);
        this.weights = properties.similarity();
        this.maps.forEach(map -> mapById.put(map.id(), map));
        calculateRarity();
        this.maps.forEach(map -> genreVectors.put(map.id(), genreVector(map.genres())));
        calculatePopularity(likeRates, properties.score());
    }

    public List<CatalogMap> maps() {
        return maps;
    }

    public CatalogMap find(Long mapId) {
        return mapById.get(mapId);
    }

    /** 품질 등급과 보정된 좋아요율을 섞은 0~1 점수. */
    public double popularity(Long mapId) {
        return popularity.get(mapId);
    }

    public double[] genreVector(Long mapId) {
        return genreVectors.get(mapId);
    }

    /** 첫 번째 장르를 더 크게, 드문 장르일수록 더 크게 본 장르 벡터. */
    public double[] genreVector(List<Genre> genres) {
        double[] vector = new double[Genre.values().length];
        for (int i = 0; i < genres.size(); i++) {
            Genre genre = genres.get(i);
            double position = i == 0 ? 1.0 : weights.subGenreWeight();
            double value = position * rarity.getOrDefault(genre, weights.maxGenreRarity());
            vector[genre.ordinal()] = Math.max(vector[genre.ordinal()], value);
        }
        return vector;
    }

    public double similarity(CatalogMap a, CatalogMap b) {
        double score = genreSimilarity(genreVector(a.id()), genreVector(b.id()));
        if (a.hasSameCreator(b)) {
            score += weights.creator();
        }
        score += weights.difficulty() * closeness(a.difficulty(), b.difficulty(), Difficulty.values().length);
        score += weights.playtime() * closeness(a.playtime(), b.playtime(), Playtime.values().length);
        if (a.language() == b.language()) {
            score += weights.language();
        }
        return score;
    }

    /** 장르만 아는 대상(장르 검색어)과 맵의 유사도. 나머지 항목은 0점이다. */
    public double genreSimilarity(double[] a, double[] b) {
        double dot = 0;
        double normA = 0;
        double normB = 0;
        for (int i = 0; i < a.length; i++) {
            dot += a[i] * b[i];
            normA += a[i] * a[i];
            normB += b[i] * b[i];
        }
        if (normA == 0 || normB == 0) {
            return 0;
        }
        return weights.genre() * dot / Math.sqrt(normA * normB);
    }

    private static double closeness(Enum<?> a, Enum<?> b, int stepCount) {
        return 1.0 - Math.abs(a.ordinal() - b.ordinal()) / (double) (stepCount - 1);
    }

    private void calculateRarity() {
        Map<Genre, Integer> counts = new EnumMap<>(Genre.class);
        for (CatalogMap map : maps) {
            map.genres().stream().distinct().forEach(genre -> counts.merge(genre, 1, Integer::sum));
        }
        counts.forEach((genre, count) -> {
            double value = Math.log(maps.size() / (double) count);
            // 모든 맵이 가진 장르도 0이 되지 않게 해서, 같은 장르끼리는 비슷하다고 계산되도록 한다.
            rarity.put(genre, Math.max(MIN_GENRE_RARITY, Math.min(weights.maxGenreRarity(), value)));
        });
    }

    private void calculatePopularity(
            Collection<MapLikeRateCount> likeRates,
            RecommendProperties.Score score
    ) {
        Map<Long, MapLikeRateCount> countById = new HashMap<>();
        likeRates.stream().filter(Objects::nonNull).forEach(count -> countById.put(count.mapId(), count));

        long downloaders = likeRates.stream().mapToLong(MapLikeRateCount::downloaders).sum();
        long likers = likeRates.stream().mapToLong(MapLikeRateCount::likers).sum();
        double average = downloaders == 0 ? 0 : likers / (double) downloaders;
        double prior = score.likeRatePrior();

        for (CatalogMap map : maps) {
            MapLikeRateCount count = countById.getOrDefault(
                    map.id(), new MapLikeRateCount(map.id(), 0, 0));
            double total = count.downloaders() + prior;
            double likeRate = total == 0 ? 0 : (count.likers() + prior * average) / total;
            double quality = map.quality().ordinal() / (double) (Quality.values().length - 1);
            popularity.put(map.id(),
                    score.qualityRatio() * quality + (1 - score.qualityRatio()) * likeRate);
        }
    }
}
