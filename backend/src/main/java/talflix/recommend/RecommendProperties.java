package talflix.recommend;

import org.springframework.boot.context.properties.ConfigurationProperties;
import org.springframework.boot.context.properties.bind.DefaultValue;

import java.time.Duration;

/**
 * 홈 추천 점수 설정. 기본값은 운영하면서 조정할 시작값이며,
 * {@code talflix.recommend.*} 속성으로 바꿀 수 있다.
 */
@ConfigurationProperties("talflix.recommend")
public record RecommendProperties(
        @DefaultValue("10m") Duration cacheTtl,
        @DefaultValue Signal signal,
        @DefaultValue Similarity similarity,
        @DefaultValue Score score,
        @DefaultValue Selection selection
) {

    /** 행동별 기본 점수와, 점수가 절반이 되는 기간(일). */
    public record Signal(
            @DefaultValue("5") double likeWeight,
            @DefaultValue("180") double likeHalfLifeDays,
            @DefaultValue("4") double downloadWeight,
            @DefaultValue("120") double downloadHalfLifeDays,
            @DefaultValue("3") double zzimWeight,
            @DefaultValue("90") double zzimHalfLifeDays,
            @DefaultValue("1") double viewWeight,
            @DefaultValue("1.5") double repeatedViewWeight,
            @DefaultValue("14") double viewHalfLifeDays,
            @DefaultValue("1") double searchWeight,
            @DefaultValue("7") double searchHalfLifeDays,
            @DefaultValue("10") int searchMaxMatches,
            @DefaultValue("5") double dismissWeight,
            @DefaultValue("180") double dismissHalfLifeDays,
            @DefaultValue("90") int viewLookbackDays,
            @DefaultValue("30") int searchLookbackDays
    ) {
    }

    /** 맵 사이 유사도의 항목별 만점. 합이 1이다. */
    public record Similarity(
            @DefaultValue("0.55") double genre,
            @DefaultValue("0.15") double creator,
            @DefaultValue("0.10") double difficulty,
            @DefaultValue("0.10") double playtime,
            @DefaultValue("0.10") double language,
            @DefaultValue("0.5") double subGenreWeight,
            @DefaultValue("2.5") double maxGenreRarity
    ) {
    }

    public record Score(
            /** 취향 점수를 평균 낼 때 사용할, 가장 잘 맞는 맵의 수. */
            @DefaultValue("3") int nearestCount,
            @DefaultValue("0.5") double dismissPenalty,
            @DefaultValue("0.6") double qualityRatio,
            /** 좋아요율을 보정할 때 끼워 넣는, 평균적으로 평가한 가상의 회원 수. */
            @DefaultValue("10") double likeRatePrior,
            @DefaultValue("10") double confidencePrior,
            @DefaultValue("0.8") double maxConfidence,
            @DefaultValue("14") int ignoredViewDays,
            @DefaultValue("3") int ignoredViewCount,
            @DefaultValue("0.7") double ignoredViewFactor
    ) {
    }

    public record Selection(
            @DefaultValue("20") int size,
            @DefaultValue("4") int discoveryCount,
            /** 응답 변환에서 빠지는 맵을 대신할 예비 맵의 수. */
            @DefaultValue("5") int reserveCount,
            @DefaultValue("2") int maxPerCreator,
            @DefaultValue("10") int maxPerPrimaryGenre,
            /** 취향으로 볼 상위 장르의 수. 새로운 발견은 이 장르가 없는 맵에서 고른다. */
            @DefaultValue("2") int tasteGenreCount
    ) {
    }
}
