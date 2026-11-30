package talflix.activity.repository;

import java.time.Instant;

/** 회원의 맵별 조회 요약. recentCount는 최근 기간에 조회한 횟수다. */
public record MapViewSummary(Long mapId, Instant lastViewedAt, long count, long recentCount) {
}
