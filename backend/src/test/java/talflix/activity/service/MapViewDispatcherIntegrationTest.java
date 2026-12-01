package talflix.activity.service;

import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import talflix.activity.domain.MapView;
import talflix.activity.repository.MapViewRepository;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.*;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.MapDetailService;
import talflix.escapemap.service.MapImageService;
import talflix.member.domain.Member;
import talflix.member.dto.MemberReactions;
import talflix.member.repository.MemberRepository;
import talflix.member.service.MemberReactionCache;

import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

/** 다른 스레드에서 저장되므로 테스트 트랜잭션 없이 실제로 커밋하고 직접 정리한다. */
@SpringBootTest
class MapViewDispatcherIntegrationTest {

    @Autowired
    MapDetailService mapDetailService;
    @Autowired
    MapViewRepository mapViewRepository;
    @Autowired
    EscapeMapRepository escapeMapRepository;
    @Autowired
    MemberRepository memberRepository;

    @MockitoBean
    MapImageService mapImageService;
    @MockitoBean
    MemberReactionCache memberReactionCache;

    Member member;
    EscapeMap map;

    @BeforeEach
    void setUp() {
        when(memberReactionCache.get(any())).thenReturn(new MemberReactions(Set.of(), Set.of()));
        member = memberRepository.save(
                Member.createLocal("map-view-test@example.com", "hash", "조회"));
        map = escapeMapRepository.save(EscapeMap.create(
                "990201", Quality.GOOD, Difficulty.NORMAL, Playtime.TIME_10M, "조회 기록 테스트", null, 0,
                "조회 제작자", Language.KOREA, List.of(Genre.JUMP), Licence.BLANK, null, null));
    }

    @AfterEach
    void tearDown() {
        mapViewRepository.deleteAll(findViews());
        escapeMapRepository.deleteById(map.getId());
        memberRepository.deleteById(member.getId());
    }

    @Test
    void detailLookupRecordsViewInBackgroundOnce() throws Exception {
        Instant before = Instant.now();
        mapDetailService.getMapInfo(member.getId(), map.getUuid());
        awaitFirstView();
        mapDetailService.getMapInfo(member.getId(), map.getUuid());
        Thread.sleep(300);

        assertThat(findViews()).singleElement().satisfies(view -> {
            assertThat(view.getMapId()).isEqualTo(map.getId());
            assertThat(view.getCreatedAt()).isBetween(before.minusMillis(1), Instant.now());
        });
    }

    private void awaitFirstView() throws InterruptedException {
        Instant deadline = Instant.now().plus(Duration.ofSeconds(5));
        while (findViews().isEmpty() && Instant.now().isBefore(deadline)) {
            Thread.sleep(50);
        }
    }

    private List<MapView> findViews() {
        return mapViewRepository.findAll().stream()
                .filter(view -> view.getMemberId().equals(member.getId()))
                .toList();
    }
}
