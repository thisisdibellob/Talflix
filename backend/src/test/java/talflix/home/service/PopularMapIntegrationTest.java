package talflix.home.service;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import talflix.activity.domain.MapDownload;
import talflix.activity.domain.MapLike;
import talflix.activity.repository.MapDownloadRepository;
import talflix.activity.repository.MapLikeRepository;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.MapImageService;
import talflix.home.dto.CachedCategoryInfo;
import talflix.home.dto.CachedSimpleMapInfo;
import talflix.member.domain.Member;
import talflix.member.repository.MemberRepository;

import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@SpringBootTest
@Transactional
class PopularMapIntegrationTest {

    @Autowired
    PopularMapService popularMapService;
    @Autowired
    HomeService homeService;
    @Autowired
    EscapeMapRepository escapeMapRepository;
    @Autowired
    MemberRepository memberRepository;
    @Autowired
    MapLikeRepository mapLikeRepository;
    @Autowired
    MapDownloadRepository mapDownloadRepository;

    @Autowired
    EntityManager entityManager;

    @MockitoBean
    MapImageService mapImageService;
    @MockitoBean
    HomeMapCacheService homeMapCacheService;

    final Instant now = Instant.now();
    final List<EscapeMap> maps = new ArrayList<>();
    Member first;
    Member second;

    @BeforeEach
    void setUp() {
        when(mapImageService.resolveThumbnailKey(anyString())).thenReturn("thumbnail.jpg");
        when(homeMapCacheService.saveHomeResponse(any())).thenAnswer(call -> call.getArgument(0));
        mapLikeRepository.deleteAllInBatch();
        mapDownloadRepository.deleteAllInBatch();
        first = memberRepository.saveAndFlush(Member.createLocal("popular-1@example.com", "hash", "하나"));
        second = memberRepository.saveAndFlush(Member.createLocal("popular-2@example.com", "hash", "둘"));
        for (int i = 0; i < 11; i++) {
            maps.add(escapeMapRepository.saveAndFlush(EscapeMap.create(
                    "9902%02d".formatted(i), Quality.GOOD, Difficulty.NORMAL, Playtime.TIME_30M,
                    "인기 테스트 " + i, null, 1, "제작자", Language.KOREA,
                    List.of(Genre.JUMP), Licence.BLANK, null, null)));
        }
    }

    @Test
    void ranksByNormalizedLikesAndDownloads() {
        // 0번: 0.4×1 + 0.6×0 = 0.4, 1번: 0.4×0 + 0.6×1 = 0.6, 2번: 0.4×0.5 + 0.6×0.5 = 0.5
        like(first, 0, now);
        like(second, 0, now);
        download(first, 1, now);
        download(second, 1, now);
        like(first, 2, now);
        download(first, 2, now);

        assertThat(popularMapService.findPopularMaps(3))
                .containsExactly(maps.get(1), maps.get(2), maps.get(0));
    }

    @Test
    void countsRepeatedDownloadsOfOneMemberOnce() {
        for (int i = 0; i < 5; i++) {
            download(first, 0, now);
        }
        download(first, 1, now);
        download(second, 1, now);

        assertThat(popularMapService.findPopularMaps(2))
                .containsExactly(maps.get(1), maps.get(0));
    }

    @Test
    void withdrawnMemberDownloadsCountOnlyInTotals() {
        // 0번은 탈퇴한 회원만 최근에 받아서 최근 인기작이 아니고, 누적으로만 뒤를 채운다.
        download(second, 0, now);
        total(1, 0, 3);
        download(first, 2, now);
        withdraw(second);

        assertThat(popularMapService.findPopularMaps(1)).containsExactly(maps.get(2));
        assertThat(popularMapService.findPopularMaps(3))
                .containsExactly(maps.get(2), maps.get(1), maps.get(0));
    }

    @Test
    void keepsDownloadsAfterWithdrawal() {
        download(second, 0, now);
        withdraw(second);

        assertThat(mapDownloadRepository.countByMapId(maps.get(0).getId())).isEqualTo(1);
        assertThat(mapDownloadRepository.findAll()).singleElement()
                .satisfies(download -> assertThat(download.getMemberId()).isNull());
        assertThat(mapDownloadRepository.countLikeRates()).singleElement()
                .satisfies(rate -> assertThat(rate.downloaders()).isZero());
    }

    @Test
    void ignoresActivityOutsidePeriod() {
        download(first, 0, now.minus(Duration.ofDays(8)));
        like(first, 0, now.minus(Duration.ofDays(8)));
        download(first, 1, now.minus(Duration.ofDays(6)));

        assertThat(popularMapService.findPopularMaps(1)).containsExactly(maps.get(1));
        // 기간 밖의 다운로드는 최근 인기작 뒤를 채우는 누적 점수에만 쓰인다.
        assertThat(popularMapService.findPopularMaps(2)).containsExactly(maps.get(1), maps.get(0));
        assertThat(popularMapService.findPopularMaps(3)).isEmpty();
    }

    @Test
    void rankingWorksWithOnlyLikes() {
        like(first, 0, now);
        like(first, 1, now);
        like(second, 1, now);

        assertThat(popularMapService.findPopularMaps(2))
                .containsExactly(maps.get(1), maps.get(0));
    }

    @Test
    void fillsShortageWithTotalsAfterRecentMaps() {
        download(first, 0, now);
        // 최근 활동이 있는 0번은 누적이 가장 높아도 한 번만 나온다.
        total(0, 9, 9);
        total(1, 1, 1);
        total(2, 0, 5);
        total(3, 3, 0);

        assertThat(popularMapService.findPopularMaps(4))
                .containsExactly(maps.get(0), maps.get(2), maps.get(3), maps.get(1));
    }

    @Test
    void ignoresTotalsWhenRecentMapsAreEnough() {
        download(first, 0, now);
        download(first, 1, now);
        total(2, 100, 100);

        assertThat(popularMapService.findPopularMaps(2))
                .containsExactly(maps.get(0), maps.get(1));
    }

    @Test
    void fillsHomeWithTotalsWithoutRecentActivity() {
        for (int i = 0; i < 10; i++) {
            total(i, 0, 1);
        }

        assertThat(homeCategories().stream()
                .filter(category -> category.category().equals("이번주 인기작 TOP 10"))
                .flatMap(category -> category.maps().stream()))
                .hasSize(10);
    }

    @Test
    void homeOmitsPopularWhenStillBelowTenAfterFilling() {
        for (int i = 0; i < 5; i++) {
            download(first, i, now);
        }
        for (int i = 5; i < 9; i++) {
            total(i, 1, 1);
        }

        assertThat(homeCategoryNames()).doesNotContain("이번주 인기작 TOP 10");
    }

    @Test
    void homeOmitsPopularWithoutActivity() {
        assertThat(popularMapService.findPopularMaps(10)).isEmpty();
        assertThat(homeCategoryNames()).doesNotContain("이번주 인기작 TOP 10");
    }

    @Test
    void homeOmitsPopularBelowTenMaps() {
        for (int i = 0; i < 9; i++) {
            download(first, i, now);
        }

        assertThat(popularMapService.findPopularMaps(10)).isEmpty();
        assertThat(homeCategoryNames()).doesNotContain("이번주 인기작 TOP 10");
    }

    @Test
    void homeShowsTenPopularMapsAfterStory() {
        for (int i = 0; i < 11; i++) {
            download(first, i, now);
        }

        assertThat(homeCategoryNames()).containsSequence("최신작", "스토리 탈출맵", "이번주 인기작 TOP 10");
        // 동점이면 id 순이라 마지막 맵이 빠진다.
        assertThat(homeCategories().stream()
                .filter(category -> category.category().equals("이번주 인기작 TOP 10"))
                .flatMap(category -> category.maps().stream())
                .map(CachedSimpleMapInfo::uuid))
                .containsExactlyElementsOf(maps.subList(0, 10).stream().map(EscapeMap::getUuid).toList());
    }

    private List<CachedCategoryInfo> homeCategories() {
        return homeService.refreshHomeCache().categoryInfos();
    }

    private List<String> homeCategoryNames() {
        return homeCategories().stream().map(CachedCategoryInfo::category).toList();
    }

    private void like(Member member, int index, Instant at) {
        mapLikeRepository.saveAndFlush(MapLike.create(member.getId(), maps.get(index).getId(), at));
    }

    private void download(Member member, int index, Instant at) {
        mapDownloadRepository.saveAndFlush(MapDownload.create(member.getId(), maps.get(index).getId(), at));
    }

    private void withdraw(Member member) {
        memberRepository.delete(member);
        memberRepository.flush();
        entityManager.clear();
        maps.replaceAll(map -> escapeMapRepository.findById(map.getId()).orElseThrow());
    }

    private void total(int index, int likes, int downloads) {
        EscapeMap map = maps.get(index);
        for (int i = 0; i < likes; i++) {
            map.increaseLikeCount();
        }
        // 최근 기간 밖의 다운로드라 누적 점수에만 반영된다.
        for (int i = 0; i < downloads; i++) {
            download(first, index, now.minus(Duration.ofDays(30 + i)));
        }
        escapeMapRepository.saveAndFlush(map);
    }
}
