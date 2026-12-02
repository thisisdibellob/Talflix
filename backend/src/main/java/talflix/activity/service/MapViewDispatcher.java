package talflix.activity.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;

import java.time.Instant;
import java.util.UUID;

/** 조회 기록을 요청 스레드와 분리해 저장한다. 저장에 실패해도 맵 조회에는 영향을 주지 않는다. */
@Component
@Slf4j
@RequiredArgsConstructor
public class MapViewDispatcher {

    private final MapActivityService mapActivityService;

    /** 저장이 늦어질 수 있으므로 조회 시각은 호출한 쪽에서 넘긴다. */
    @Async("mapViewExecutor")
    public void dispatch(UUID memberId, Long mapId, Instant viewedAt) {
        try {
            mapActivityService.recordView(memberId, mapId, viewedAt);
        } catch (RuntimeException exception) {
            log.warn("[MAP VIEW] View record failed: mapId={}", mapId, exception);
        }
    }
}
