package talflix.escapemapsync.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemapsync.domain.EscapeMapRow;
import talflix.escapemapsync.domain.EscapeMapSyncFailedException;
import talflix.escapemapsync.domain.EscapeMapSyncIssue;
import talflix.escapemapsync.domain.EscapeMapSyncResult;

import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EscapeMapSyncServiceTest {

    @Mock
    private EscapeMapRepository repository;

    private EscapeMapSyncService syncService() {
        return new EscapeMapSyncService(repository, new EscapeValidService());
    }

    @Test
    void separatesUnavailableInvalidAndDuplicateCountsInSheetOrder() {
        List<EscapeMapRow> rows = List.of(
                row("001", 2, "001001", "basic", ""),
                row("001", 3, "001002", "없는값", ""),
                row("001", 4, "001003", "basic", "TRUE"),
                row("002", 2, "001004", "basic", ""),
                row("002", 3, "", "", "TRUE"),
                row("003", 2, "001004", "basic", "")
        );
        EscapeMap toDelete = existingMap("001003");

        when(repository.findAllByCodeIn(Set.of("001003"))).thenReturn(List.of(toDelete));
        when(repository.findAllByCodeIn(Set.of("001001"))).thenReturn(List.of());

        EscapeMapSyncResult result = syncService().synchronizeRows(rows, "구글 시트", 3);

        assertThat(result.total()).isEqualTo(6);
        assertThat(result.inserted()).isEqualTo(1);
        assertThat(result.deleted()).isEqualTo(1);
        assertThat(result.unavailable()).isEqualTo(2);
        assertThat(result.invalid()).isEqualTo(1);
        assertThat(result.duplicate()).isEqualTo(2);
        verify(repository).deleteAll(List.of(toDelete));

        // 중복 행도 시트 위치 순서대로 정렬되고, 다른 위치를 사유로 알려준다
        assertThat(result.issues())
                .extracting(EscapeMapSyncIssue::tab, EscapeMapSyncIssue::rowNumber, EscapeMapSyncIssue::type)
                .containsExactly(
                        tuple("001", 3L, EscapeMapSyncIssue.Type.INVALID),
                        tuple("001", 4L, EscapeMapSyncIssue.Type.UNAVAILABLE),
                        tuple("002", 2L, EscapeMapSyncIssue.Type.DUPLICATE),
                        tuple("002", 3L, EscapeMapSyncIssue.Type.UNAVAILABLE),
                        tuple("003", 2L, EscapeMapSyncIssue.Type.DUPLICATE)
                );
        assertThat(result.issues().get(2).reason()).isEqualTo("같은 코드가 다른 행에도 있음: 003 탭 2행");
        assertThat(result.issues().get(3).code()).isEqualTo("<빈 코드>");
    }

    @Test
    void failureCarriesProblemRowsWhenNoRowIsValid() {
        List<EscapeMapRow> rows = List.of(
                row("001", 2, "001001", "없는값", ""),
                row("001", 3, "1234", "basic", "")
        );

        assertThatThrownBy(() -> syncService().synchronizeRows(rows, "구글 시트", 1))
                .isInstanceOfSatisfying(EscapeMapSyncFailedException.class, exception ->
                        assertThat(exception.issues())
                                .extracting(EscapeMapSyncIssue::rowNumber)
                                .containsExactly(2L, 3L)
                );

        verify(repository, never()).saveAll(any());
    }

    private EscapeMapRow row(String tab, long rowNumber, String code, String quality, String unavailable) {
        return new EscapeMapRow(
                tab, rowNumber, code, quality, "쉬움", "15m", "맵 " + code, "14.07.03", "0",
                "제작자", "한국어", "점프", "BLANK", "출처", "", unavailable
        );
    }

    private EscapeMap existingMap(String code) {
        return EscapeMap.create(
                code, Quality.BASIC, Difficulty.EASY, Playtime.TIME_15M, "맵", LocalDate.of(2014, 7, 3), 0,
                "제작자", Language.KOREA, List.of(Genre.JUMP), Licence.BLANK, null, "출처"
        );
    }
}
