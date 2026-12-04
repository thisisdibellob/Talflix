package talflix.escapemapsync.sheet;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import talflix.escapemapsync.service.EscapeMapSyncService;
import talflix.escapemapsync.service.EscapeValidService;
import talflix.escapemapsync.domain.EscapeMapSyncIssue;
import talflix.escapemapsync.domain.EscapeMapSyncResult;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.repository.EscapeMapRepository;

import java.util.ArrayList;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class EscapeMapSheetSyncServiceTest {

    private static final String SHEET_ID = "sheet-id";
    private static final List<String> HEADER = List.of(
            "코드", "제목", "퀄리티", "난이도", "플레이타임", "출시일", "제작자",
            "인원", "언어", "장르", "라이센스", "출처", "이용불가"
    );

    @Mock
    private GoogleSheetClient sheetClient;

    @Mock
    private EscapeMapRepository repository;

    private EscapeMapSheetSyncService sheetSyncService;

    @BeforeEach
    void setUp() {
        sheetSyncService = new EscapeMapSheetSyncService(
                sheetClient,
                new EscapeMapSyncService(repository, new EscapeValidService()),
                SHEET_ID,
                "설정",
                "B1",
                List.of("포맷-맵 데이터"),
                "반영결과",
                "반영오류"
        );
    }

    @Test
    void readsDataTabsOnlyAndPadsOmittedTrailingCells(CapturedOutput output) {
        when(sheetClient.getSheetTitles(SHEET_ID))
                .thenReturn(List.of("설정", "001-맵 데이터", "포맷-맵 데이터", "빈 탭", "반영결과", "반영오류"));
        when(sheetClient.batchGetValues(SHEET_ID, List.of("'001-맵 데이터'", "'빈 탭'")))
                .thenReturn(List.of(
                        List.of(
                                HEADER,
                                // 이용불가 열이 비어 있어 시트 응답에서 생략된 행
                                List.of("001001", "정상 맵", "basic", "쉬움", "15m", "14.07.03", "",
                                        "0", "한국어", "점프, 모험", "BLANK", "출처 값"),
                                List.of("", "", ""),
                                List.of("001002", "오류 맵", "없는값", "쉬움", "15m", "14.07.03", "제작자",
                                        "0", "한국어", "점프", "BLANK", "출처 값")
                        ),
                        List.of()
                ));
        when(repository.findAllByCodeIn(Set.of("001001"))).thenReturn(List.of());

        EscapeMapSyncResult result = sheetSyncService.synchronize();

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<EscapeMap>> captor = ArgumentCaptor.forClass(Iterable.class);
        verify(repository).saveAll(captor.capture());

        List<EscapeMap> savedMaps = new ArrayList<>();
        captor.getValue().forEach(savedMaps::add);

        assertThat(savedMaps).singleElement().satisfies(map -> {
            assertThat(map.getCode()).isEqualTo("001001");
            assertThat(map.getCreator()).isEqualTo("Unknown");
        });
        // 빈 행(3행)을 건너뛰어도 시트 화면의 행 번호(4행)로 오류 위치를 알려준다
        assertThat(output).contains("001002 : quality에 지원하지 않는 값이 있음: '없는값' (001-맵 데이터 탭 4행)");

        // 시트에 기록할 결과: 탭 이름과 시트 화면의 행 번호로 문제 행을 알려준다
        assertThat(result.total()).isEqualTo(2);
        assertThat(result.inserted()).isEqualTo(1);
        assertThat(result.invalid()).isEqualTo(1);
        assertThat(result.issues()).singleElement().satisfies(issue -> {
            assertThat(issue.tab()).isEqualTo("001-맵 데이터");
            assertThat(issue.rowNumber()).isEqualTo(4);
            assertThat(issue.code()).isEqualTo("001002");
            assertThat(issue.type()).isEqualTo(EscapeMapSyncIssue.Type.INVALID);
        });
    }

    @Test
    void failsWithoutTouchingDbWhenRequiredHeaderIsMissing() {
        when(sheetClient.getSheetTitles(SHEET_ID)).thenReturn(List.of("설정", "001"));
        when(sheetClient.batchGetValues(SHEET_ID, List.of("'001'")))
                .thenReturn(List.of(List.of(
                        List.of("코드", "제목"),
                        List.of("001001", "맵")
                )));

        assertThatThrownBy(() -> sheetSyncService.synchronize())
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("001 탭 : 필수 헤더 누락 'quality'");

        verify(repository, never()).saveAll(any());
    }

    @Test
    void readsVersionFromSettingsTab() {
        when(sheetClient.batchGetValues(SHEET_ID, List.of("'설정'!B1")))
                .thenReturn(List.of(List.of(List.of(" 3 "))));

        assertThat(sheetSyncService.readVersion()).isEqualTo("3");
    }

    @Test
    void returnsNullWhenVersionCellIsEmpty() {
        when(sheetClient.batchGetValues(SHEET_ID, List.of("'설정'!B1")))
                .thenReturn(List.of(List.of()));

        assertThat(sheetSyncService.readVersion()).isNull();
    }

    @Test
    void escapesSingleQuoteInTabName() {
        assertThat(EscapeMapSheetSyncService.quoteTab("It's 맵")).isEqualTo("'It''s 맵'");
    }
}
