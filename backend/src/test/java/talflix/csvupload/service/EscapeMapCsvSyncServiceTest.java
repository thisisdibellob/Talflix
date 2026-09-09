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
import talflix.escapemap.repository.EscapeMapRepository;

import java.nio.file.Files;
import java.nio.file.Path;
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
                001002,basic,쉬움,15m,오류 맵,14.07.03,0,제작자,한국어,점프,BLANK,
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
        assertThat(output).contains("001002 : sourceUrl 값이 비어 있음 (maps.csv 3행)");
    }
}
