package talflix.activity.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.context.ApplicationEventPublisher;
import talflix.activity.domain.MapActivityChangedEvent;
import talflix.activity.domain.MapDismiss;
import talflix.activity.domain.MapDownload;
import talflix.activity.domain.MapView;
import talflix.activity.repository.MapDismissRepository;
import talflix.activity.repository.MapDownloadRepository;
import talflix.activity.repository.MapLikeRepository;
import talflix.activity.repository.MapViewRepository;
import talflix.activity.repository.MapZzimRepository;

import java.time.Duration;
import java.time.Instant;
import java.time.ZoneId;
import java.time.temporal.ChronoUnit;
import java.util.List;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MapActivityServiceTest {

    @Mock
    MapLikeRepository mapLikeRepository;

    @Mock
    MapZzimRepository mapZzimRepository;

    @Mock
    MapDownloadRepository mapDownloadRepository;

    @Mock
    MapViewRepository mapViewRepository;

    @Mock
    MapDismissRepository mapDismissRepository;

    @Mock
    ApplicationEventPublisher eventPublisher;

    @InjectMocks
    MapActivityService mapActivityService;

    @Test
    void recordsViewWhenNotViewedWithinDedupWindow() {
        UUID memberUuid = UUID.randomUUID();
        Instant before = Instant.now();
        when(mapViewRepository.existsByMemberUuidAndMapIdAndCreatedAtAfter(
                eq(memberUuid), eq(1L), any(Instant.class)
        )).thenReturn(false);

        mapActivityService.recordView(memberUuid, 1L);

        ArgumentCaptor<Instant> afterCaptor = ArgumentCaptor.forClass(Instant.class);
        verify(mapViewRepository).existsByMemberUuidAndMapIdAndCreatedAtAfter(
                eq(memberUuid), eq(1L), afterCaptor.capture()
        );
        Duration window = Duration.between(afterCaptor.getValue(), Instant.now());
        assertTrue(window.compareTo(MapActivityService.VIEW_DEDUP_WINDOW) >= 0);
        assertTrue(afterCaptor.getValue().isBefore(before));

        ArgumentCaptor<MapView> viewCaptor = ArgumentCaptor.forClass(MapView.class);
        verify(mapViewRepository).save(viewCaptor.capture());
        assertEquals(memberUuid, viewCaptor.getValue().getMemberUuid());
        assertEquals(1L, viewCaptor.getValue().getMapId());
    }

    @Test
    void skipsViewWhenAlreadyViewedWithinDedupWindow() {
        UUID memberUuid = UUID.randomUUID();
        when(mapViewRepository.existsByMemberUuidAndMapIdAndCreatedAtAfter(
                eq(memberUuid), eq(1L), any(Instant.class)
        )).thenReturn(true);

        mapActivityService.recordView(memberUuid, 1L);

        verify(mapViewRepository, never()).save(any());
    }

    @Test
    void recordsDismissOnlyOnce() {
        UUID memberUuid = UUID.randomUUID();
        when(mapDismissRepository.existsByMemberUuidAndMapId(memberUuid, 1L))
                .thenReturn(false, true);

        mapActivityService.recordDismiss(memberUuid, 1L);
        mapActivityService.recordDismiss(memberUuid, 1L);

        ArgumentCaptor<MapDismiss> captor = ArgumentCaptor.forClass(MapDismiss.class);
        verify(mapDismissRepository).save(captor.capture());
        assertEquals(memberUuid, captor.getValue().getMemberUuid());
        assertEquals(1L, captor.getValue().getMapId());
    }

    @Test
    void removesDismiss() {
        UUID memberUuid = UUID.randomUUID();

        mapActivityService.removeDismiss(memberUuid, 1L);

        verify(mapDismissRepository).deleteByMemberUuidAndMapId(memberUuid, 1L);
    }

    @Test
    void returnsDismissedMapIds() {
        UUID memberUuid = UUID.randomUUID();
        when(mapDismissRepository.findMapIdsByMemberUuid(memberUuid))
                .thenReturn(List.of(1L, 3L));

        assertEquals(Set.of(1L, 3L), mapActivityService.findDismissedMapIds(memberUuid));
    }

    @Test
    void publishesChangeOnlyWhenLikeActuallyChanges() {
        UUID memberUuid = UUID.randomUUID();
        when(mapLikeRepository.existsByMemberUuidAndMapId(memberUuid, 1L)).thenReturn(false, true);
        when(mapLikeRepository.deleteByMemberUuidAndMapId(memberUuid, 1L)).thenReturn(0);

        mapActivityService.recordLike(memberUuid, 1L);
        mapActivityService.recordLike(memberUuid, 1L);
        mapActivityService.removeLike(memberUuid, 1L);

        verify(eventPublisher).publishEvent(new MapActivityChangedEvent(memberUuid));
    }

    @Test
    void recordsDownloadOfSameMapOncePerDay() {
        UUID memberUuid = UUID.randomUUID();
        when(mapDownloadRepository.existsByMemberUuidAndMapIdAndCreatedAtGreaterThanEqual(
                eq(memberUuid), eq(1L), any(Instant.class)
        )).thenReturn(false, true);

        mapActivityService.recordDownload(memberUuid, 1L);
        mapActivityService.recordDownload(memberUuid, 1L);

        ArgumentCaptor<MapDownload> captor = ArgumentCaptor.forClass(MapDownload.class);
        verify(mapDownloadRepository).save(captor.capture());
        Instant startOfDay = captor.getValue().getCreatedAt()
                .atZone(ZoneId.of("Asia/Seoul")).truncatedTo(ChronoUnit.DAYS).toInstant();
        verify(mapDownloadRepository, times(2)).existsByMemberUuidAndMapIdAndCreatedAtGreaterThanEqual(
                memberUuid, 1L, startOfDay);
        verify(eventPublisher).publishEvent(new MapActivityChangedEvent(memberUuid));
    }
}
