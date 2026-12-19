package talflix.escapemap.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.dto.CachedMapDetail;

import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MapDetailCacheTest {

    @Mock
    MapDetailReader reader;
    @InjectMocks
    MapDetailCache cache;

    final UUID mapId = UUID.randomUUID();

    @Test
    void readsDatabaseOnlyOnce() {
        when(reader.readAll()).thenReturn(List.of(detail(1)));

        cache.find(mapId);
        cache.find(mapId);

        verify(reader, times(1)).readAll();
        verify(reader, never()).read(mapId);
    }

    @Test
    void findsMapAddedAfterLoad() {
        when(reader.readAll()).thenReturn(List.of());
        when(reader.read(mapId)).thenReturn(Optional.of(detail(1)));

        assertThat(cache.find(mapId)).isPresent();
        assertThat(cache.find(mapId)).isPresent();

        verify(reader, times(1)).read(mapId);
    }

    @Test
    void refreshReplacesAndRemoves() {
        when(reader.readAll()).thenReturn(List.of(detail(1)));
        cache.reload();

        when(reader.read(mapId)).thenReturn(Optional.of(detail(2)));
        cache.refresh(mapId);
        assertThat(cache.find(mapId).orElseThrow().likeCount()).isEqualTo(2);

        when(reader.read(mapId)).thenReturn(Optional.empty());
        cache.refresh(mapId);
        assertThat(cache.find(mapId)).isEmpty();
    }

    @Test
    void scheduledReloadFailureKeepsPreviousValues() {
        when(reader.readAll()).thenReturn(List.of(detail(1))).thenThrow(new IllegalStateException("DB 장애"));
        cache.reload();

        assertThatThrownBy(cache::reload).isInstanceOf(IllegalStateException.class);

        assertThat(cache.find(mapId)).isPresent();
    }

    @Test
    void failedReloadAfterSyncLoadsAgainOnNextRequest() {
        when(reader.readAll())
                .thenReturn(List.of(detail(1)))
                .thenThrow(new IllegalStateException("DB 장애"))
                .thenReturn(List.of(detail(2)));
        cache.reload();

        cache.reloadOrInvalidate();

        assertThat(cache.find(mapId).orElseThrow().likeCount()).isEqualTo(2);
    }

    /** 다시 채우는 도중 커밋된 좋아요가, 먼저 읽은 오래된 값에 덮이지 않아야 한다. */
    @Test
    void refreshDuringReloadIsNotLost() throws Exception {
        CountDownLatch reading = new CountDownLatch(1);
        CountDownLatch proceed = new CountDownLatch(1);
        when(reader.readAll()).thenAnswer(call -> {
            reading.countDown();
            proceed.await(5, TimeUnit.SECONDS);
            return List.of(detail(1));
        });
        when(reader.read(mapId)).thenReturn(Optional.of(detail(2)));

        CompletableFuture<Void> reload = CompletableFuture.runAsync(cache::reload);
        reading.await(5, TimeUnit.SECONDS);
        CompletableFuture<Void> refresh = CompletableFuture.runAsync(() -> cache.refresh(mapId));
        Thread.sleep(100);
        proceed.countDown();
        CompletableFuture.allOf(reload, refresh).get(5, TimeUnit.SECONDS);

        assertThat(cache.find(mapId).orElseThrow().likeCount()).isEqualTo(2);
    }

    private CachedMapDetail detail(int likeCount) {
        return new CachedMapDetail(
                1L, mapId, "990301", Quality.GOOD, Difficulty.NORMAL, Playtime.TIME_10M, "캐시 테스트",
                null, 1, "제작자", Language.KOREA, List.of(Genre.JUMP), null, Licence.FREE, likeCount, 0, 0);
    }
}
