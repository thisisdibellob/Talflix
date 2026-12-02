package talflix.activity.repository;

import java.time.Instant;

/** 회원이 특정 맵에 마지막으로 활동한 시각. */
public record MapActivityTime(Long mapId, Instant at) {
}
