package talflix.csvupload.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.boot.test.system.CapturedOutput;
import org.springframework.boot.test.system.OutputCaptureExtension;
import talflix.csvupload.service.EscapeMapCsvSyncService;
import talflix.csvupload.service.EscapeValidService;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.repository.EscapeMapRepository;

import java.nio.file.Files;
import java.nio.file.Path;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith({MockitoExtension.class, OutputCaptureExtension.class})
class EscapeMapCsvSyncServiceTest {

    @Mock
    private EscapeMapRepository repository;

    @TempDir
    private Path directory;

    @Test
    void skipsInvalidRowsAndLogsCodeWithReason(CapturedOutput output) throws Exception {
        Files.writeString(directory.resolve("maps.csv"), """
                code,quality,difficulty,playtime,title,releaseDate,players,creator,language,genres,licence,sourceUrl
                001001,basic,쉬움,15m,정상 맵,14.07.03,0,,한국어,"점프, 모험",BLANK,출처 값
                001002,unknown-quality,쉬움,15m,오류 맵,14.07.03,0,제작자,한국어,점프,BLANK,출처 값
                """);

        when(repository.findAllByCodeIn(Set.of("001001"))).thenReturn(List.of());

        EscapeMapCsvSyncService syncService = new EscapeMapCsvSyncService(
                repository,
                new EscapeValidService()
        );

        syncService.synchronizeDirectory(directory);

        @SuppressWarnings("unchecked")
        ArgumentCaptor<Iterable<EscapeMap>> captor = ArgumentCaptor.forClass(Iterable.class);
        verify(repository).saveAll(captor.capture());
        verify(repository).flush();

        List<EscapeMap> savedMaps = new java.util.ArrayList<>();
        captor.getValue().forEach(savedMaps::add);

        assertThat(savedMaps).singleElement().satisfies(map -> {
            assertThat(map.getCode()).isEqualTo("001001");
            assertThat(map.getCreator()).isEqualTo("Unknown");
            assertThat(map.getSourceUrl()).isEqualTo("출처 값");
        });
        assertThat(output).contains("001002 : quality에 지원하지 않는 값이 있음: 'unknown-quality' (maps.csv 3행)");
    }

    @Test
    void deletesExistingMapWhenMarkedUnavailable(CapturedOutput output) throws Exception {
        Files.writeString(directory.resolve("maps.csv"), """
                code,quality,difficulty,playtime,title,releaseDate,players,creator,language,genres,licence,sourceUrl,unavailable
                001001,basic,쉬움,15m,정상 맵,14.07.03,0,제작자,한국어,점프,BLANK,출처 값,TRUE
                001002,basic,쉬움,15m,신규 맵,14.07.03,0,제작자,한국어,점프,BLANK,출처 값2,FALSE
                """);

        EscapeMap existing = EscapeMap.create(
                "001001",
                Quality.BASIC,
                Difficulty.EASY,
                Playtime.TIME_15M,
                "정상 맵",
                LocalDate.of(2014, 7, 3),
                0,
                "제작자",
                Language.KOREA,
                List.of(Genre.JUMP),
                Licence.BLANK,
                null,
                "출처 값"
        );

        when(repository.findAllByCodeIn(Set.of("001001"))).thenReturn(List.of(existing));
        when(repository.findAllByCodeIn(Set.of("001002"))).thenReturn(List.of());

        EscapeMapCsvSyncService syncService = new EscapeMapCsvSyncService(
                repository,
                new EscapeValidService()
        );

        syncService.synchronizeDirectory(directory);

        verify(repository).deleteAll(List.of(existing));
        assertThat(output).contains("001001 : 이용불가로 전환되어 DB에서 삭제됨");
    }

    @Test
    void excludesFormatTemplateFileFromSync() throws Exception {
        Files.writeString(directory.resolve("maps.csv"), """
                code,quality,difficulty,playtime,title,releaseDate,players,creator,language,genres,licence,sourceUrl
                001001,basic,쉬움,15m,정상 맵,14.07.03,0,제작자,한국어,점프,BLANK,출처 값
                """);
        Files.writeString(directory.resolve("포맷-맵 데이터.csv"), """
                code,quality,difficulty,playtime,title,releaseDate,players,creator,language,genres,licence,sourceUrl
                ,,,,,,,,,,,
                """);

        EscapeMapCsvSyncService syncService = new EscapeMapCsvSyncService(
                repository,
                new EscapeValidService()
        );

        List<Path> csvFiles = syncService.listCsvFiles(directory);

        assertThat(csvFiles)
                .extracting(path -> path.getFileName().toString())
                .containsExactly("maps.csv");
    }
}
