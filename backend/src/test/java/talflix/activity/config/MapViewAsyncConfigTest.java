package talflix.activity.config;

import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.AnnotationConfigApplicationContext;
import talflix.activity.service.MapActivityService;
import talflix.activity.service.MapViewDispatcher;

import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;

import static org.junit.jupiter.api.Assertions.assertTimeoutPreemptively;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.verify;

class MapViewAsyncConfigTest {

    private final MapActivityService mapActivityService = mock(MapActivityService.class);

    @Test
    void callerNeitherWaitsNorFailsWhenDatabaseIsBlockedAndQueueIsFull() {
        CountDownLatch blocked = new CountDownLatch(1);
        doAnswer(invocation -> {
            blocked.await();
            return null;
        }).when(mapActivityService).recordView(any(), any(), any());

        try (AnnotationConfigApplicationContext context = createContext()) {
            MapViewDispatcher dispatcher = context.getBean(MapViewDispatcher.class);

            assertTimeoutPreemptively(Duration.ofSeconds(3), () -> {
                for (int i = 0; i < MapViewAsyncConfig.QUEUE_CAPACITY + 10; i++) {
                    dispatcher.dispatch(UUID.randomUUID(), 1L, Instant.now());
                }
            });
            blocked.countDown();
        }
    }

    @Test
    void keepsRecordingAfterFailure() {
        UUID failing = UUID.randomUUID();
        UUID next = UUID.randomUUID();
        Instant viewedAt = Instant.now();
        doThrow(new IllegalStateException("저장 실패"))
                .when(mapActivityService).recordView(failing, 1L, viewedAt);

        try (AnnotationConfigApplicationContext context = createContext()) {
            MapViewDispatcher dispatcher = context.getBean(MapViewDispatcher.class);

            dispatcher.dispatch(failing, 1L, viewedAt);
            dispatcher.dispatch(next, 1L, viewedAt);

            verify(mapActivityService, timeout(3000)).recordView(failing, 1L, viewedAt);
            verify(mapActivityService, timeout(3000)).recordView(next, 1L, viewedAt);
        }
    }

    private AnnotationConfigApplicationContext createContext() {
        AnnotationConfigApplicationContext context = new AnnotationConfigApplicationContext();
        context.registerBean(MapActivityService.class, () -> mapActivityService);
        context.register(MapViewAsyncConfig.class, MapViewDispatcher.class);
        context.refresh();
        return context;
    }
}
