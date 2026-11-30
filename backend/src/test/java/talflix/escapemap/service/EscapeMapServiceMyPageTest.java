package talflix.escapemap.service;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import talflix.activity.service.MapActivityService;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.DownloadedMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.member.domain.Member;
import talflix.member.dto.MyPageRequest;
import talflix.member.repository.MemberRepository;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class EscapeMapServiceMyPageTest {

    @Mock
    EscapeMapRepository escapeMapRepository;

    @Mock
    RecommendService recommendService;

    @Mock
    MapImageService mapImageService;

    @Mock
    SimpleMapInfoMapper simpleMapInfoMapper;

    @Mock
    MemberRepository memberRepository;

    @Mock
    MapActivityService mapActivityService;

    @InjectMocks
    EscapeMapService escapeMapService;

    @Test
    void findsDownloadedMapsByUuidAndIgnoresInvalidFileNames() {
        Member member = Member.createLocal("my-page-test@example.com", "password-hash", "마이페이지 테스트");
        EscapeMap escapeMap = EscapeMap.create(
                "001001", Quality.BASIC, Difficulty.EASY, Playtime.TIME_5M, "테스트 맵", null, 1,
                "테스트 제작자", Language.KOREA, List.of(Genre.PUZZLE), Licence.FREE, null, null
        );
        when(memberRepository.findById(member.getUuid())).thenReturn(Optional.of(member));
        when(escapeMapRepository.findAllByUuidIn(List.of(escapeMap.getUuid())))
                .thenReturn(List.of(escapeMap));
        when(simpleMapInfoMapper.from(escapeMap)).thenReturn(Optional.empty());

        List<DownloadedMapInfo> result = escapeMapService.getMembersMapSimpleInfo(
                member.getUuid(),
                new MyPageRequest(List.of("001001", "my world", escapeMap.getUuid().toString()))
        ).downloadedMaps();

        assertEquals(
                List.of(new DownloadedMapInfo(escapeMap.getUuid(), "테스트 맵", null)),
                result
        );
    }
}
