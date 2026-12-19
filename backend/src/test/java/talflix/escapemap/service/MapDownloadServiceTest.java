package talflix.escapemap.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.test.util.ReflectionTestUtils;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import talflix.activity.service.MapActivityService;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.ClientPlatform;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.MapDownloadResponse;
import talflix.escapemap.exception.DailyDownloadLimitExceededException;
import talflix.escapemap.exception.MapDownloadNotAllowedException;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.member.domain.Member;
import talflix.member.repository.MemberRepository;

import java.net.URI;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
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
    void setUp() {
        mapDownloadService = new MapDownloadService(
                escapeMapRepository,
                memberRepository,
                s3Presigner,
                mapActivityService
        );
        ReflectionTestUtils.setField(mapDownloadService, "bucket", "test-bucket");
    }

    @Test
    void recordsDownloadAfterCreatingDownloadUrl() throws Exception {
        stubPresignedUrl();
        UUID mapId = UUID.randomUUID();
        Member member = createMember();
        EscapeMap escapeMap = createEscapeMap(Licence.FREE);
        when(memberRepository.findByIdForUpdate(member.getId()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuid(mapId))
                .thenReturn(Optional.of(escapeMap));

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(
                member.getId(),
                mapId,
                ClientPlatform.IOS
        );

        assertEquals(1, member.getCurrentDownloadCount());
        assertEquals(4, response.remainingDownloads());
        assertEquals(5, response.dailyLimit());
        assertEquals(List.of("001001"), member.getDownloadMaps());
        assertEquals(escapeMap.getUuid() + ".mcworld", response.fileName());
        verify(memberRepository).findByIdForUpdate(member.getId());
        verify(escapeMapRepository).findByUuid(mapId);
        verify(mapActivityService).recordDownload(member.getId(), escapeMap.getId());
    }

    @ParameterizedTest
    @EnumSource(value = Licence.class, names = {"FREE", "ALLOWED", "PERMITTED"})
    void allowsPermittedLicencesOnIos(Licence licence) throws Exception {
        stubPresignedUrl();
        UUID mapId = UUID.randomUUID();
        Member member = createMember();
        EscapeMap escapeMap = createEscapeMap(licence);
        when(memberRepository.findByIdForUpdate(member.getId()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuid(mapId))
                .thenReturn(Optional.of(escapeMap));

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(
                member.getId(),
                mapId,
                ClientPlatform.IOS
        );

        assertEquals(1, member.getCurrentDownloadCount());
        assertEquals(List.of("001001"), member.getDownloadMaps());
        assertEquals(escapeMap.getUuid() + ".mcworld", response.fileName());
        verify(s3Presigner).presignGetObject(any(GetObjectPresignRequest.class));
        verify(mapActivityService).recordDownload(member.getId(), escapeMap.getId());
    }

    @ParameterizedTest
    @EnumSource(
            value = Licence.class,
            names = {"NONEXISTENCE", "BLANK", "NOT_FILE", "NOT_ADS", "NOT_PERMITTED", "RIGHT_RESERVED"}
    )
    void rejectsUnpermittedLicencesOnIosWithoutSideEffects(Licence licence) {
        UUID mapId = UUID.randomUUID();
        Member member = createMember();
        EscapeMap escapeMap = createEscapeMap(licence);
        when(memberRepository.findByIdForUpdate(member.getId()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuid(mapId))
                .thenReturn(Optional.of(escapeMap));

        MapDownloadNotAllowedException exception = assertThrows(
                MapDownloadNotAllowedException.class,
                () -> mapDownloadService.createDownloadUrl(member.getId(), mapId, ClientPlatform.IOS)
        );

        assertEquals(HttpStatus.FORBIDDEN, exception.getStatusCode());
        assertEquals(MapDownloadNotAllowedException.MESSAGE, exception.getReason());
        assertEquals(0, member.getCurrentDownloadCount());
        assertTrue(member.getDownloadMaps().isEmpty());
        verify(s3Presigner, never()).presignGetObject(any(GetObjectPresignRequest.class));
        verify(mapActivityService, never()).recordDownload(any(), any());
    }

    @Test
    void checksLicenceBeforeDailyLimitOnIos() throws Exception {
        stubPresignedUrl();
        UUID allowedMapId = UUID.randomUUID();
        UUID blockedMapId = UUID.randomUUID();
        Member member = createMember();
        EscapeMap allowedMap = createEscapeMap(Licence.FREE);
        EscapeMap blockedMap = createEscapeMap(Licence.RIGHT_RESERVED);
        when(memberRepository.findByIdForUpdate(member.getId()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuid(allowedMapId))
                .thenReturn(Optional.of(allowedMap));
        when(escapeMapRepository.findByUuid(blockedMapId))
                .thenReturn(Optional.of(blockedMap));

        for (int count = 0; count < 5; count++) {
            mapDownloadService.createDownloadUrl(member.getId(), allowedMapId, ClientPlatform.IOS);
        }

        assertThrows(
                MapDownloadNotAllowedException.class,
                () -> mapDownloadService.createDownloadUrl(member.getId(), blockedMapId, ClientPlatform.IOS)
        );
        assertEquals(5, member.getCurrentDownloadCount());
        verify(s3Presigner, times(5)).presignGetObject(any(GetObjectPresignRequest.class));
    }

    @ParameterizedTest
    @EnumSource(Licence.class)
    void allowsAllLicencesOnAndroid(Licence licence) throws Exception {
        stubPresignedUrl();
        UUID mapId = UUID.randomUUID();
        Member member = createMember();
        EscapeMap escapeMap = createEscapeMap(licence);
        when(memberRepository.findByIdForUpdate(member.getId()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuid(mapId))
                .thenReturn(Optional.of(escapeMap));

        MapDownloadResponse response = mapDownloadService.createDownloadUrl(
                member.getId(),
                mapId,
                ClientPlatform.ANDROID
        );

        assertEquals(1, member.getCurrentDownloadCount());
        assertEquals(List.of("001001"), member.getDownloadMaps());
        assertEquals(escapeMap.getUuid() + ".mcworld", response.fileName());
        verify(s3Presigner).presignGetObject(any(GetObjectPresignRequest.class));
        verify(mapActivityService).recordDownload(member.getId(), escapeMap.getId());
    }

    @Test
    void rejectsDownloadAfterMemberUsesDailyLimit() throws Exception {
        stubPresignedUrl();
        UUID mapId = UUID.randomUUID();
        Member member = createMember();
        EscapeMap escapeMap = createEscapeMap(Licence.FREE);
        when(memberRepository.findByIdForUpdate(member.getId()))
                .thenReturn(Optional.of(member));
        when(escapeMapRepository.findByUuid(mapId))
                .thenReturn(Optional.of(escapeMap));

        for (int count = 0; count < 5; count++) {
            mapDownloadService.createDownloadUrl(member.getId(), mapId, ClientPlatform.IOS);
        }

        assertThrows(
                DailyDownloadLimitExceededException.class,
                () -> mapDownloadService.createDownloadUrl(member.getId(), mapId, ClientPlatform.IOS)
        );
        assertEquals(5, member.getCurrentDownloadCount());
        verify(s3Presigner, times(5))
                .presignGetObject(any(GetObjectPresignRequest.class));
        verify(mapActivityService, times(5))
                .recordDownload(member.getId(), escapeMap.getId());
    }

    private void stubPresignedUrl() throws Exception {
        when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class)))
                .thenReturn(presignedGetObjectRequest);
        when(presignedGetObjectRequest.url())
                .thenReturn(URI.create("https://example.com/001001.mcworld").toURL());
    }

    private Member createMember() {
        return Member.createLocal(
                "download-test@example.com",
                "password-hash",
                "다운로드 테스트"
        );
    }

    private EscapeMap createEscapeMap(Licence licence) {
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
                licence,
                null,
                null
        );
    }
}
