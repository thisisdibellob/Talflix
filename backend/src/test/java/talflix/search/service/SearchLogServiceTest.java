package talflix.search.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.search.domain.SearchLog;
import talflix.search.repository.SearchLogRepository;

import java.time.Instant;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SearchLogServiceTest {

    @Mock
    SearchLogRepository searchLogRepository;

    @InjectMocks
    SearchLogService searchLogService;

    UUID memberUuid = UUID.randomUUID();

    @Test
    void savesNewNameSearchWhenNoRecentSearch() {
        when(searchLogRepository.findFirstByMemberUuidOrderBySearchedAtDesc(memberUuid))
                .thenReturn(Optional.empty());

        searchLogService.recordSearch(memberUuid, " 점프 맵 ", 3);

        ArgumentCaptor<SearchLog> captor = ArgumentCaptor.forClass(SearchLog.class);
        verify(searchLogRepository).save(captor.capture());
        assertEquals("점프 맵", captor.getValue().getKeyword());
        assertEquals("점프맵", captor.getValue().getNormalizedKeyword());
        assertEquals(3L, captor.getValue().getResultCount());
    }

    @Test
    void mergesQueryTypedRightAfterPreviousOne() {
        SearchLog previous = SearchLog.create(memberUuid, "점프", "점프", 10, Instant.now().minusSeconds(1));
        when(searchLogRepository.findFirstByMemberUuidOrderBySearchedAtDesc(memberUuid))
                .thenReturn(Optional.of(previous));

        searchLogService.recordSearch(memberUuid, "점프맵", 4);

        verify(searchLogRepository, never()).save(any());
        assertEquals("점프맵", previous.getKeyword());
        assertEquals(4L, previous.getResultCount());
    }

    @Test
    void mergesShortenedQuery() {
        SearchLog previous = SearchLog.create(memberUuid, "점프맵", "점프맵", 4, Instant.now().minusSeconds(1));
        when(searchLogRepository.findFirstByMemberUuidOrderBySearchedAtDesc(memberUuid))
                .thenReturn(Optional.of(previous));

        searchLogService.recordSearch(memberUuid, "점프", 10);

        verify(searchLogRepository, never()).save(any());
        assertEquals("점프", previous.getKeyword());
    }

    @Test
    void savesNewRowForUnrelatedQuery() {
        SearchLog previous = SearchLog.create(memberUuid, "점프", "점프", 10, Instant.now().minusSeconds(1));
        when(searchLogRepository.findFirstByMemberUuidOrderBySearchedAtDesc(memberUuid))
                .thenReturn(Optional.of(previous));

        searchLogService.recordSearch(memberUuid, "공포", 2);

        verify(searchLogRepository).save(any(SearchLog.class));
        assertEquals("점프", previous.getKeyword());
    }

    @Test
    void savesNewRowWhenPreviousSearchIsOutsideMergeWindow() {
        Instant old = Instant.now().minus(SearchLogService.MERGE_WINDOW).minusSeconds(1);
        SearchLog previous = SearchLog.create(memberUuid, "점프", "점프", 10, old);
        when(searchLogRepository.findFirstByMemberUuidOrderBySearchedAtDesc(memberUuid))
                .thenReturn(Optional.of(previous));

        searchLogService.recordSearch(memberUuid, "점프맵", 4);

        verify(searchLogRepository).save(any(SearchLog.class));
        assertEquals("점프", previous.getKeyword());
    }

    @Test
    void ignoresBlankQuery() {
        searchLogService.recordSearch(memberUuid, "   ", 0);

        verifyNoInteractions(searchLogRepository);
    }
}
