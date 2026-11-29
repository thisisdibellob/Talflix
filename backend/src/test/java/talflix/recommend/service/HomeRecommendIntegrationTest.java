package talflix.recommend.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.transaction.annotation.Transactional;
import talflix.activity.service.MapActivityService;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.MapImageService;
import talflix.home.dto.CategoryInfo;
import talflix.member.domain.Member;
import talflix.member.repository.MemberRepository;
import talflix.recommend.domain.MemberActivity;
import talflix.search.service.SearchLogService;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyList;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Transactional
class HomeRecommendIntegrationTest {

    @Autowired
    HomeRecommendService homeRecommendService;
    @Autowired
    MemberActivityReader memberActivityReader;
    @Autowired
    MapCatalogProvider mapCatalogProvider;
    @Autowired
    MapActivityService mapActivityService;
    @Autowired
    SearchLogService searchLogService;
    @Autowired
    EscapeMapRepository escapeMapRepository;
    @Autowired
    MemberRepository memberRepository;
    @Autowired
    MockMvc mockMvc;

    @MockitoBean
    MapImageService mapImageService;
    @MockitoBean
    RecommendCacheService recommendCacheService;

    Member member;
    EscapeMap first;
    EscapeMap second;
    EscapeMap third;

    @BeforeEach
    void setUp() {
        when(mapImageService.createThumbnailUrlWithCode(anyString())).thenReturn("thumbnail-url");
        member = memberRepository.saveAndFlush(
                Member.createLocal("recommend-test@example.com", "hash", "추천"));
        first = save("990101", Genre.JUMP);
        second = save("990102", Genre.JUMP);
        third = save("990103", Genre.HORROR);
        mapCatalogProvider.invalidate();
    }

    @Test
    void readsAllActivity() {
        mapActivityService.recordLike(member.getUuid(), first.getId());
        mapActivityService.recordZzim(member.getUuid(), first.getId());
        mapActivityService.recordDownload(member.getUuid(), first.getId());
        mapActivityService.recordDownload(member.getUuid(), first.getId());
        mapActivityService.recordDismiss(member.getUuid(), third.getId());
        mapActivityService.recordView(member.getUuid(), second.getId());
        searchLogService.recordSearch(member.getUuid(), "공포", 1);
        searchLogService.recordGenres(member.getUuid(), List.of(Genre.HORROR));
        searchLogService.recordGenres(member.getUuid(), List.of(Genre.HORROR, Genre.JUMP));

        MemberActivity activity = memberActivityReader.read(member.getUuid(), Instant.now());

        assertThat(activity.likes()).hasSize(1);
        assertThat(activity.zzims()).hasSize(1);
        assertThat(activity.downloads()).hasSize(1);
        assertThat(activity.dismisses()).hasSize(1);
        assertThat(activity.views()).singleElement().satisfies(view -> {
            assertThat(view.count()).isEqualTo(1);
            assertThat(view.recentCount()).isEqualTo(1);
        });
        assertThat(activity.keywordSearches()).hasSize(1);
        assertThat(activity.genreSearches()).hasSize(2);
    }

    @Test
    void recommendsMapsExceptAlreadyLikedAndSavesToCache() {
        mapActivityService.recordLike(member.getUuid(), first.getId());
        when(recommendCacheService.findResultKey(member.getUuid())).thenReturn(Optional.of("key"));
        when(recommendCacheService.find("key")).thenReturn(Optional.empty());

        CategoryInfo result = homeRecommendService.getRecommendCategory(member.getUuid());

        assertThat(result.category()).isEqualTo("추천작");
        assertThat(result.maps()).extracting("uuid")
                .contains(second.getUuid(), third.getUuid())
                .doesNotContain(first.getUuid());
        verify(recommendCacheService).save(eq("key"), anyList());
    }

    @Test
    void returnsCachedMapsInOrder() {
        when(recommendCacheService.findResultKey(member.getUuid())).thenReturn(Optional.of("key"));
        when(recommendCacheService.find("key")).thenReturn(Optional.of(
                List.of(third.getId(), 99999999L, first.getId())));

        CategoryInfo result = homeRecommendService.getRecommendCategory(member.getUuid());

        assertThat(result.maps()).extracting("uuid")
                .containsExactly(third.getUuid(), first.getUuid());
        verify(recommendCacheService, never()).save(any(), any());
    }

    @Test
    void recommendAndDismissRequireLogin() throws Exception {
        mockMvc.perform(get("/api/home/recommend")).andExpect(status().isUnauthorized());
        mockMvc.perform(put("/api/escape-map/" + first.getUuid() + "/dismiss"))
                .andExpect(status().isUnauthorized());
    }

    private EscapeMap save(String code, Genre genre) {
        return escapeMapRepository.saveAndFlush(EscapeMap.create(
                code, Quality.GOOD, Difficulty.NORMAL, Playtime.TIME_10M, "추천 " + code, null, 0,
                "creator" + code, Language.KOREA, List.of(genre), Licence.values()[0], null, null));
    }
}
