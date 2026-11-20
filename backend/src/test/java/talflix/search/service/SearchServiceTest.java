package talflix.search.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.domain.Specification;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.SimpleMapInfoMapper;
import talflix.search.domain.SimpleCreatorInfo;
import talflix.search.dto.SearchCategoryRequest;

import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.lenient;

@ExtendWith(MockitoExtension.class)
class SearchServiceTest {

    @Mock
    EscapeMapRepository escapeMapRepository;

    @Mock
    SimpleMapInfoMapper simpleMapInfoMapper;

    @Mock
    SimpleCreatorInfoMapper simpleCreatorInfoMapper;

    SearchService searchService;

    @BeforeEach
    void setUp() {
        searchService = new SearchService(escapeMapRepository, simpleMapInfoMapper, simpleCreatorInfoMapper);
        lenient().when(simpleMapInfoMapper.from(any(EscapeMap.class)))
                .thenAnswer(invocation -> {
                    EscapeMap escapeMap = invocation.getArgument(0);
                    return Optional.of(SimpleMapInfo.from(escapeMap, "thumbnail-url"));
                });
        lenient().when(simpleCreatorInfoMapper.from(anyString()))
                .thenAnswer(invocation -> {
                    String creator = invocation.getArgument(0);
                    return Optional.of(SimpleCreatorInfo.from(creator, "thumbnail-url"));
                });
    }

    @Test
    void searchesMapNameAndTrimsInput() {
        EscapeMap escapeMap = createMap("001001", "운명의 모험", "화이트크림");
        Pageable pageable = PageRequest.of(0, 20);
        when(escapeMapRepository.searchByMapName("운명", pageable))
                .thenReturn(new PageImpl<>(List.of(escapeMap), pageable, 1));

        Page<SimpleMapInfo> result = searchService.searchName(
                "  운 명  ",
                pageable
        );

        assertEquals(1, result.getTotalElements());
        assertEquals("운명의 모험", result.getContent().get(0).title());
        assertEquals(escapeMap.getUuid(), result.getContent().get(0).uuid());
    }

    @Test
    void searchesCreatorsByNameAndDedupesByCreator() {
        Pageable pageable = PageRequest.of(0, 20);
        when(escapeMapRepository.searchDistinctCreatorNames("whitecream", pageable))
                .thenReturn(new PageImpl<>(List.of("화이트크림"), pageable, 1));

        Page<SimpleCreatorInfo> result = searchService.searchCreator(
                " White Cream ",
                pageable
        );

        assertEquals(1, result.getTotalElements());
        assertEquals("화이트크림", result.getContent().get(0).creator());
    }

    @Test
    void blankNameReturnsEmptyPageWithoutQueryingRepository() {
        Page<SimpleMapInfo> result = searchService.searchName(
                "   ",
                PageRequest.of(0, 20)
        );

        assertTrue(result.isEmpty());
        verifyNoInteractions(escapeMapRepository);
    }

    @Test
    void categorySearchCapsPageSizeAtTwenty() {
        EscapeMap escapeMap = createMap("001002", "어려운 맵", "제작자");
        SearchCategoryRequest request = new SearchCategoryRequest(
                null,
                Difficulty.HARD,
                null,
                null,
                List.of(Genre.PUZZLE, Genre.STORY)
        );
        ArgumentCaptor<Pageable> pageableCaptor = ArgumentCaptor.forClass(Pageable.class);
        when(escapeMapRepository.findAll(
                anySpecification(),
                any(Pageable.class)
        )).thenReturn(new PageImpl<>(List.of(escapeMap)));

        Page<SimpleMapInfo> result = searchService.searchCategory(
                request,
                PageRequest.of(2, 100)
        );

        assertEquals("어려운 맵", result.getContent().get(0).title());
        assertEquals(escapeMap.getUuid(), result.getContent().get(0).uuid());
        verify(escapeMapRepository).findAll(
                anySpecification(),
                pageableCaptor.capture()
        );
        assertEquals(2, pageableCaptor.getValue().getPageNumber());
        assertEquals(20, pageableCaptor.getValue().getPageSize());
    }

    @Test
    void categoryWithoutConditionReturnsEmptyPage() {
        SearchCategoryRequest request = new SearchCategoryRequest(
                null,
                null,
                null,
                null,
                null
        );

        Page<SimpleMapInfo> result = searchService.searchCategory(
                request,
                PageRequest.of(0, 20)
        );

        assertTrue(result.isEmpty());
        verifyNoInteractions(escapeMapRepository);
    }

    private EscapeMap createMap(String code, String title, String creator) {
        return EscapeMap.create(
                code,
                Quality.GOOD,
                Difficulty.HARD,
                Playtime.TIME_30M,
                title,
                null,
                1,
                creator,
                Language.KOREA,
                List.of(Genre.PUZZLE),
                Licence.BLANK,
                null,
                null
        );
    }

    private Specification<EscapeMap> anySpecification() {
        return any();
    }
}
