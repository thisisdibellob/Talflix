package talflix.escapemap.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import talflix.activity.service.MapActivityService;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.MapDownloadResponse;
import talflix.escapemap.exception.DailyDownloadLimitExceededException;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.member.domain.Member;
import talflix.member.repository.MemberRepository;

import java.net.URI;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MapDownloadServiceTest {

    @Mock
    EscapeMapRepository escapeMapRepository;

    @Mock
    MemberRepository memberRepository;

    @Mock
    S3Presigner s3Presigner;

    @Mock
    MapActivityService mapActivityService;

    @Mock
    PresignedGetObjectRequest presignedGetObjectRequest;

    MapDownloadService mapDownloadService;

    @BeforeEach
    void setUp() throws Exception {
        mapDownloadService = new MapDownloadService(
                escapeMapRepository,
                memberRepository,
                s3Presigner,
                mapActivityService
        );
        ReflectionTestUtils.setField(mapDownloadService, "bucket", "test-bucket");

        when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class)))
                .thenReturn(presignedGetObjectRequest);
        when(presignedGetObjectRequest.url())
                .thenReturn(URI.create("https://example.com/001001.mcworld").toURL());
    }

    @Test
    void incrementsDownloadCountAfterCreatingDownloadUrl() {
        UUID mapUuid = UUID.randomUUID();
        Member member = createMember();
        EscapeMap escapeMap = createEscapeMap();
        when(memberRepository.findByUuidForUpdate(member.getUuid()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuidForUpdate(mapUuid))
                .thenReturn(Optional.of(escapeMap));

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(
                member.getUuid(),
                mapUuid
        );

        assertEquals(1, escapeMap.getDownloadCount());
        assertEquals(1, member.getCurrentDownloadCount());
        assertEquals(4, response.remainingDownloads());
        assertEquals(5, response.dailyLimit());
        assertEquals(List.of("001001"), member.getDownloadMaps());
        assertEquals("001001.mcworld", response.fileName());
        verify(memberRepository).findByUuidForUpdate(member.getUuid());
        verify(escapeMapRepository).findByUuidForUpdate(mapUuid);
        verify(mapActivityService).recordDownload(member.getUuid(), escapeMap.getId());
    }

    @Test
    void rejectsDownloadAfterMemberUsesDailyLimit() {
        UUID mapUuid = UUID.randomUUID();
        Member member = createMember();
        EscapeMap escapeMap = createEscapeMap();
        when(memberRepository.findByUuidForUpdate(member.getUuid()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuidForUpdate(mapUuid))
                .thenReturn(Optional.of(escapeMap));

        for (int count = 0; count < 5; count++) {
            mapDownloadService.createDownloadUrl(member.getUuid(), mapUuid);
        }

        assertThrows(
                DailyDownloadLimitExceededException.class,
                () -> mapDownloadService.createDownloadUrl(member.getUuid(), mapUuid)
        );
        assertEquals(5, member.getCurrentDownloadCount());
        assertEquals(5, escapeMap.getDownloadCount());
        verify(s3Presigner, times(5))
                .presignGetObject(any(GetObjectPresignRequest.class));
        verify(mapActivityService, times(5))
                .recordDownload(member.getUuid(), escapeMap.getId());
    }

    private Member createMember() {
        return Member.createLocal(
                "download-test@example.com",
                "password-hash",
                "다운로드 테스트"
        );
    }

    private EscapeMap createEscapeMap() {
        return EscapeMap.create(
                "001001",
                Quality.BASIC,
                Difficulty.EASY,
                Playtime.TIME_5M,
                "테스트 맵",
                null,
                1,
                "테스트 제작자",
                Language.KOREA,
                List.of(Genre.PUZZLE),
                Licence.FREE,
                null,
                null
        );
    }
}
