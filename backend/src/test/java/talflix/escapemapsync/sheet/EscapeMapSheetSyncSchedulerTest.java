package talflix.escapemapsync.sheet;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.web.client.ResourceAccessException;

import java.util.List;
import talflix.escapemap.service.MapDetailCache;
import talflix.escapemapsync.domain.EscapeMapSyncFailedException;
import talflix.escapemapsync.domain.EscapeMapSyncIssue;
import talflix.escapemapsync.domain.EscapeMapSyncResult;
import talflix.home.service.HomeService;
import talflix.recommend.service.MapCatalogProvider;

import static org.mockito.ArgumentMatchers.any;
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

    @Mock
    private EscapeMapSheetResultWriter resultWriter;

    private EscapeMapSheetSyncScheduler scheduler;

    @BeforeEach
    void setUp() {
        lenient().when(redisTemplate.opsForValue()).thenReturn(valueOperations);
        scheduler = new EscapeMapSheetSyncScheduler(sheetSyncService, redisTemplate, homeService, mapDetailCache, mapCatalogProvider, resultWriter);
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
        EscapeMapSyncResult result = new EscapeMapSyncResult(10, 1, 2, 7, 0, 0, 0, 0, List.of());
        when(sheetSyncService.readVersion()).thenReturn("4");
        when(valueOperations.get(KEY)).thenReturn("3");
        when(sheetSyncService.synchronize()).thenReturn(result);

        scheduler.syncIfVersionChanged();

        verify(sheetSyncService).synchronize();
        verify(valueOperations).set(KEY, "4");
        verify(homeService).refreshHomeCache();
        verify(mapDetailCache).reloadOrInvalidate();
        verify(mapCatalogProvider).invalidate();
        verify(resultWriter).writeSuccess("4", result);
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
        // 실패 사유는 한 번만 시트에 기록한다
        verify(resultWriter, times(1)).writeFailure("4", "필수 헤더 누락", List.of());
        verify(resultWriter, never()).writeSuccess(anyString(), any());
    }

    @Test
    void writesProblemRowsWhenWholeSyncFails() {
        List<EscapeMapSyncIssue> issues = List.of(new EscapeMapSyncIssue(
                "001", 2, "001001", EscapeMapSyncIssue.Type.INVALID, "quality 값이 비어 있음"
        ));
        when(sheetSyncService.readVersion()).thenReturn("5");
        when(valueOperations.get(KEY)).thenReturn("4");
        doThrow(new EscapeMapSyncFailedException("검증을 통과한 행이 없습니다", issues))
                .when(sheetSyncService).synchronize();

        scheduler.syncIfVersionChanged();

        verify(resultWriter).writeFailure("5", "검증을 통과한 행이 없습니다", issues);
    }

    @Test
    void retriesSameVersionAfterTemporaryError() {
        when(sheetSyncService.readVersion()).thenReturn("4");
        when(valueOperations.get(KEY)).thenReturn("3");
        doThrow(new ResourceAccessException("timeout")).when(sheetSyncService).synchronize();

        scheduler.syncIfVersionChanged();
        scheduler.syncIfVersionChanged();

        verify(sheetSyncService, times(2)).synchronize();
        // 매분 재시도해도 결과 탭에는 한 줄만 남긴다
        verify(resultWriter, times(1)).writeRetrying(anyString(), anyString());
        verify(resultWriter, never()).writeFailure(anyString(), anyString(), any());
    }

    @Test
    void skipsWhenVersionCellIsEmpty() {
        when(sheetSyncService.readVersion()).thenReturn(null);

        scheduler.syncIfVersionChanged();

        verify(sheetSyncService, never()).synchronize();
    }
}
