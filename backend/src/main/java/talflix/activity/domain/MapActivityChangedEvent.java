package talflix.activity.domain;

import java.util.UUID;

/** 추천 결과에서 제외할 맵이 달라지는 활동(좋아요, 찜, 다운로드, 관심없음)이 바뀌었을 때 발행한다. */
public record MapActivityChangedEvent(UUID memberUuid) {
}
