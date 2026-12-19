package talflix.escapemap.service;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.context.annotation.Import;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import software.amazon.awssdk.services.s3.presigner.S3Presigner;
import software.amazon.awssdk.services.s3.presigner.model.GetObjectPresignRequest;
import software.amazon.awssdk.services.s3.presigner.model.PresignedGetObjectRequest;
import talflix.activity.service.MapViewDispatcher;
import talflix.escapemap.controller.EscapeMapController;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.dto.DetailMapInfoResponse;
import talflix.escapemap.exception.MapDownloadNotAllowedException;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.member.domain.Member;
import talflix.member.dto.MyPageRequest;
import talflix.member.repository.MemberRepository;
import talflix.member.security.MemberPrincipal;
import talflix.support.CountingDataSourceConfig;

import java.net.URI;
import java.time.Duration;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static talflix.support.CountingDataSourceConfig.CONNECTIONS;

/** 커밋 이후의 캐시 갱신을 확인해야 하므로 테스트 트랜잭션 없이 실제로 커밋하고 직접 정리한다. */
@SpringBootTest
@Import(CountingDataSourceConfig.class)
class MapDetailCacheIntegrationTest {

    @Autowired
    EscapeMapController controller;
    @Autowired
    MapDetailCache mapDetailCache;
    @Autowired
    EscapeMapRepository escapeMapRepository;
    @Autowired
    MemberRepository memberRepository;

    @MockitoBean
    MapImageService mapImageService;
    @MockitoBean
    MapViewDispatcher mapViewDispatcher;
    @MockitoBean
    StringRedisTemplate redisTemplate;
    @MockitoBean
    S3Presigner s3Presigner;

    final Map<String, String> redis = new ConcurrentHashMap<>();
    Member member;
    EscapeMap map;
    MemberPrincipal principal;

    @BeforeEach
    @SuppressWarnings("unchecked")
    void setUp() throws Exception {
        PresignedGetObjectRequest presigned = mock(PresignedGetObjectRequest.class);
        when(presigned.url()).thenReturn(URI.create("https://example.com/map.mcworld").toURL());
        when(s3Presigner.presignGetObject(any(GetObjectPresignRequest.class))).thenReturn(presigned);
        ValueOperations<String, String> operations = mock(ValueOperations.class);
        when(redisTemplate.opsForValue()).thenReturn(operations);
        when(operations.get(any())).thenAnswer(call -> redis.get((String) call.getArgument(0)));
        doAnswer(call -> redis.put(call.getArgument(0), call.getArgument(1)))
                .when(operations).set(anyString(), anyString(), any(Duration.class));
        when(redisTemplate.delete(anyString()))
                .thenAnswer(call -> redis.remove((String) call.getArgument(0)) != null);
        when(mapImageService.createThumbnailUrlWithCode(anyString())).thenReturn("thumbnail-url");
        when(mapImageService.createImageUrls(anyString())).thenReturn(List.of("image-url"));

        member = memberRepository.save(Member.createLocal("map-cache@example.com", "hash", "캐시"));
        map = escapeMapRepository.save(EscapeMap.create(
                "990301", Quality.GOOD, Difficulty.NORMAL, Playtime.TIME_10M, "캐시 테스트", null, 0,
                "캐시 제작자", Language.KOREA, List.of(Genre.JUMP), Licence.BLANK, null, null));
        principal = new MemberPrincipal(member.getId(), member.getEmail(), member.getName(), member.getGrade());
        mapDetailCache.reload();
    }

    @AfterEach
    void tearDown() {
        memberRepository.deleteById(member.getId());
        escapeMapRepository.deleteById(map.getId());
        mapDetailCache.reload();
    }

    @Test
    void cachedDetailDoesNotUseDatabaseConnection() {
        detail();
        CONNECTIONS.set(0);

        detail();

        assertThat(CONNECTIONS.get()).isZero();
    }

    @Test
    void myPageWarmsMemberCache() {
        controller.getMembersMapSimpleInfo(principal, new MyPageRequest(List.of()));
        CONNECTIONS.set(0);

        detail();

        assertThat(CONNECTIONS.get()).isZero();
    }

    @Test
    void reactionsAndDownloadsAreVisibleImmediatelyWithoutDatabase() {
        detail();
        controller.like(principal, map.getUuid());
        controller.zzim(principal, map.getUuid());
        // 같은 날 두 번 받아도 다운로드 수는 1이다.
        controller.download(principal, map.getUuid(), null);
        controller.download(principal, map.getUuid(), null);
        CONNECTIONS.set(0);

        DetailMapInfoResponse added = detail();

        assertThat(CONNECTIONS.get()).isZero();
        assertThat(added.isLike()).isTrue();
        assertThat(added.isFavorite()).isTrue();
        assertThat(added.likeCount()).isEqualTo(1);
        assertThat(added.favoriteCount()).isEqualTo(1);
        assertThat(added.downloadCount()).isEqualTo(1);
        assertThat(added.downloadable()).isTrue();

        controller.unlike(principal, map.getUuid());
        controller.removeZzim(principal, map.getUuid());

        DetailMapInfoResponse removed = detail();

        assertThat(removed.isLike()).isFalse();
        assertThat(removed.isFavorite()).isFalse();
        assertThat(removed.likeCount()).isZero();
        assertThat(removed.favoriteCount()).isZero();
    }

    @Test
    void downloadableAndDownloadFollowClientPlatformPolicy() {
        // BLANK 라이선스 맵은 iOS에서는 차단되고 Android(및 헤더 없음)에서는 허용된다.
        assertThat(controller.info(principal, map.getUuid(), "ios").downloadable()).isFalse();
        assertThat(controller.info(principal, map.getUuid(), "IOS").downloadable()).isFalse();
        assertThat(controller.info(principal, map.getUuid(), "android").downloadable()).isTrue();
        assertThat(controller.info(principal, map.getUuid(), null).downloadable()).isTrue();

        assertThatThrownBy(() -> controller.download(principal, map.getUuid(), "ios"))
                .isInstanceOf(MapDownloadNotAllowedException.class);
        assertThat(detail().downloadCount()).isZero();

        EscapeMap permittedMap = escapeMapRepository.save(EscapeMap.create(
                "990302", Quality.GOOD, Difficulty.NORMAL, Playtime.TIME_10M, "허용 테스트", null, 0,
                "캐시 제작자", Language.KOREA, List.of(Genre.JUMP), Licence.PERMITTED, null, null));
        try {
            mapDetailCache.refresh(permittedMap.getUuid());
            assertThat(controller.info(principal, permittedMap.getUuid(), "ios").downloadable()).isTrue();
            assertThat(controller.download(principal, permittedMap.getUuid(), "ios").getStatusCode().value())
                    .isEqualTo(200);
        } finally {
            escapeMapRepository.deleteById(permittedMap.getId());
            mapDetailCache.refresh(permittedMap.getUuid());
        }
    }

    private DetailMapInfoResponse detail() {
        return controller.info(principal, map.getUuid(), null);
    }
}
