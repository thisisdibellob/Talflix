package talflix.csvupload.sheet;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.web.client.ResourceAccessException;
import talflix.escapemap.service.MapDetailCache;
import talflix.home.service.HomeService;
import talflix.recommend.service.MapCatalogProvider;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.lenient;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EscapeMapSheetSyncSchedulerTest {

    private static final String KEY = EscapeMapSheetSyncScheduler.APPLIED_VERSION_KEY;

    @Mock
    private EscapeMapSheetSyncService sheetSyncService;

    @Mock
    private RedisTemplate<String, String> redisTemplate;

    @Mock
    private ValueOperations<String, String> valueOperations;

    @Mock
    private HomeService homeService;

    @Mock
    private MapDetailCache mapDetailCache;

    @Mock
    private MapCatalogProvider mapCatalogProvider;

    private EscapeMapSheetSyncScheduler scheduler;

    @BeforeEach
    void setUp() {
        lenient().when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        scheduler = new EscapeMapSheetSyncScheduler(sheetSyncService, redisTemplate, homeService, mapDetailCache, mapCatalogProvider, false);
    }

    @Test
    void skipsWhenVersionAlreadyApplied() {
        when(sheetSyncService.readVersion()).thenReturn("3");
        when(valueOperations.get(KEY)).thenReturn("3");

        scheduler.syncIfVersionChanged();

        verify(sheetSyncService, never()).synchronize();
        verify(homeService, never()).refreshHomeCache();
    }

    @Test
    void synchronizesAndStoresVersionWhenChanged() {
        when(sheetSyncService.readVersion()).thenReturn("4");
        when(valueOperations.get(KEY)).thenReturn("3");

        scheduler.syncIfVersionChanged();

        verify(sheetSyncService).synchronize();
        verify(valueOperations).set(KEY, "4");
        verify(homeService).refreshHomeCache();
        verify(mapDetailCache).reloadOrInvalidate();
        verify(mapCatalogProvider).invalidate();
    }

    @Test
    void keepsAppliedVersionWhenHomeCacheRefreshFails() {
        when(sheetSyncService.readVersion()).thenReturn("4");
        when(valueOperations.get(KEY)).thenReturn("3");
        doThrow(new IllegalStateException("redis down")).when(homeService).refreshHomeCache();

        scheduler.syncIfVersionChanged();

        verify(valueOperations).set(KEY, "4");
        verify(mapDetailCache).reloadOrInvalidate();
        verify(mapCatalogProvider).invalidate();
    }

    @Test
    void doesNotRetrySameVersionAfterSheetContentError() {
        when(sheetSyncService.readVersion()).thenReturn("4");
        when(valueOperations.get(KEY)).thenReturn("3");
        doThrow(new IllegalStateException("필수 헤더 누락")).when(sheetSyncService).synchronize();

        scheduler.syncIfVersionChanged();
        scheduler.syncIfVersionChanged();

        verify(sheetSyncService, times(1)).synchronize();
        verify(valueOperations, never()).set(anyString(), anyString());
        verify(homeService, never()).refreshHomeCache();
        verify(mapDetailCache, never()).reloadOrInvalidate();
        verify(mapCatalogProvider, never()).invalidate();
    }

    @Test
    void retriesSameVersionAfterTemporaryError() {
        when(sheetSyncService.readVersion()).thenReturn("4");
        when(valueOperations.get(KEY)).thenReturn("3");
        doThrow(new ResourceAccessException("timeout")).when(sheetSyncService).synchronize();

        scheduler.syncIfVersionChanged();
        scheduler.syncIfVersionChanged();

        verify(sheetSyncService, times(2)).synchronize();
    }

    @Test
    void skipsWhenVersionCellIsEmpty() {
        when(sheetSyncService.readVersion()).thenReturn(null);

        scheduler.syncIfVersionChanged();

        verify(sheetSyncService, never()).synchronize();
    }

    @Test
    void refusesToStartWhenCsvAutoSyncIsAlsoEnabled() {
        assertThatThrownBy(() -> new EscapeMapSheetSyncScheduler(sheetSyncService, redisTemplate, homeService, mapDetailCache, mapCatalogProvider, true))
                .isInstanceOf(IllegalStateException.class);
    }
}
