package talflix.escapemapsync.sheet;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.escapemapsync.domain.EscapeMapSyncIssue;
import talflix.escapemapsync.domain.EscapeMapSyncResult;

import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EscapeMapSheetResultWriterTest {

    private static final String SHEET_ID = "sheet-id";
    // 2026-12-04 12:00:00 (Asia/Seoul)
    private static final Clock CLOCK = Clock.fixed(Instant.parse("2026-12-04T03:00:00Z"), ZoneId.of("UTC"));

    @Mock
    private GoogleSheetClient sheetClient;

    private EscapeMapSheetResultWriter writer;

    @BeforeEach
    void setUp() {
        writer = new EscapeMapSheetResultWriter(sheetClient, SHEET_ID, "반영결과", "반영오류", CLOCK);
    }

    @Test
    void createsMissingTabsWithHeaderBeforeWriting() {
        when(sheetClient.getSheetTitles(SHEET_ID)).thenReturn(List.of("001", "설정"));

        writer.writeSuccess("1", new EscapeMapSyncResult(1, 1, 0, 0, 0, 0, 0, 0, List.of()));

        verify(sheetClient).addSheets(SHEET_ID, List.of("반영결과", "반영오류"));
        verify(sheetClient).updateValues(SHEET_ID, "'반영결과'!A1", List.of(EscapeMapSheetResultWriter.RESULT_HEADER));
    }

    @Test
    void appendsSummaryRowAndRewritesIssueTab() {
        when(sheetClient.getSheetTitles(SHEET_ID)).thenReturn(List.of("001", "반영결과", "반영오류"));
        EscapeMapSyncIssue issue = new EscapeMapSyncIssue(
                "001", 4, "001002", EscapeMapSyncIssue.Type.INVALID, "quality에 지원하지 않는 값이 있음: '없는값'"
        );

        writer.writeSuccess("3", new EscapeMapSyncResult(685, 1, 4, 653, 2, 26, 1, 0, List.of(issue)));

        verify(sheetClient, never()).addSheets(anyString(), anyList());
        verify(sheetClient).appendValues(SHEET_ID, "'반영결과'!A1", List.of(List.of(
                "2026-12-04 12:00:00", "3", "성공", 685, 1, 4, 653, 2, 26, 1, 0, ""
        )));
        verify(sheetClient).clearValues(SHEET_ID, "'반영오류'");
        verify(sheetClient).updateValues(SHEET_ID, "'반영오류'!A1", List.of(
                EscapeMapSheetResultWriter.ISSUE_HEADER,
                List.of("2026-12-04 12:00:00", "3", "001", 4L, "001002", "오류", "quality에 지원하지 않는 값이 있음: '없는값'")
        ));
    }

    @Test
    void writesFailureReasonWithEmptyCounts() {
        when(sheetClient.getSheetTitles(SHEET_ID)).thenReturn(List.of("반영결과", "반영오류"));

        writer.writeFailure("4", "001 탭 : 필수 헤더 누락 'quality'", List.of());

        verify(sheetClient).appendValues(SHEET_ID, "'반영결과'!A1", List.of(List.of(
                "2026-12-04 12:00:00", "4", "실패", "", "", "", "", "", "", "", "", "001 탭 : 필수 헤더 누락 'quality'"
        )));
        // 문제 행이 없을 때도 이번 반영 기준으로 오류 탭을 새로 쓴다
        verify(sheetClient).updateValues(SHEET_ID, "'반영오류'!A1", List.of(
                EscapeMapSheetResultWriter.ISSUE_HEADER,
                List.of("2026-12-04 12:00:00", "4", "", "", "", "", "반영하지 않은 행이 없습니다.")
        ));
    }

    @Test
    void retryingDoesNotTouchIssueTab() {
        when(sheetClient.getSheetTitles(SHEET_ID)).thenReturn(List.of("반영결과", "반영오류"));

        writer.writeRetrying("5", "일시적인 오류");

        verify(sheetClient).appendValues(eq(SHEET_ID), eq("'반영결과'!A1"), any());
        verify(sheetClient, never()).clearValues(anyString(), anyString());
    }

    @Test
    void limitsIssueRowsAndNotesOmittedCount() {
        when(sheetClient.getSheetTitles(SHEET_ID)).thenReturn(List.of("반영결과", "반영오류"));
        int count = EscapeMapSheetResultWriter.MAX_ISSUE_ROWS + 3;
        List<EscapeMapSyncIssue> issues = java.util.stream.IntStream.range(0, count)
                .mapToObj(i -> new EscapeMapSyncIssue("001", i + 2, "", EscapeMapSyncIssue.Type.UNAVAILABLE, "이용불가로 제외됨"))
                .toList();

        writer.writeFailure("6", "검증을 통과한 행이 없습니다", issues);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<List<List<Object>>> captor = ArgumentCaptor.forClass(List.class);
        verify(sheetClient).updateValues(eq(SHEET_ID), eq("'반영오류'!A1"), captor.capture());

        List<List<Object>> rows = captor.getValue();
        // 헤더 + 상한만큼의 행 + 생략 안내 한 줄
        assertThat(rows).hasSize(EscapeMapSheetResultWriter.MAX_ISSUE_ROWS + 2);
        assertThat(rows.get(rows.size() - 1).get(6)).isEqualTo("외 3건 생략. 서버 로그에서 확인하세요.");
    }

    @Test
    void swallowsWriteErrors() {
        when(sheetClient.getSheetTitles(SHEET_ID)).thenReturn(List.of("반영결과", "반영오류"));
        doThrow(new IllegalStateException("403")).when(sheetClient).appendValues(anyString(), anyString(), any());

        // 기록 실패가 호출한 쪽(스케줄러)으로 퍼지지 않아야 한다
        writer.writeSuccess("7", new EscapeMapSyncResult(1, 1, 0, 0, 0, 0, 0, 0, List.of()));
        writer.writeRetrying("7", "일시적인 오류");
    }
}
