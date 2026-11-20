package talflix.search.service;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.transaction.annotation.Transactional;
import talflix.escapemap.domain.EscapeMap;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Language;
import talflix.escapemap.domain.type.Licence;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.escapemap.service.MapImageService;
import talflix.search.domain.SimpleCreatorInfo;
import talflix.search.dto.SearchCategoryRequest;

import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.when;

@SpringBootTest
@Transactional
class SearchServiceIntegrationTest {

    @Autowired
    SearchService searchService;

    @Autowired
    EscapeMapRepository escapeMapRepository;

    @MockitoBean
    MapImageService mapImageService;

    @BeforeEach
    void setUp() {
        when(mapImageService.createThumbnailUrlWithCode(anyString()))
                .thenReturn("thumbnail-url");
    }

    @Test
    void treatsLikeWildcardsAsNormalCharactersAndIgnoresSpaces() {
        EscapeMap expected = createMap(
                "990001",
                "100%\t특수_맵\u00A0테스트\u3000",
                List.of(Genre.PUZZLE)
        );
        EscapeMap wildcardLookalike = createMap(
                "990002",
                "100X 특수A맵",
                List.of(Genre.PUZZLE)
        );
        escapeMapRepository.saveAllAndFlush(List.of(expected, wildcardLookalike));

        Page<SimpleMapInfo> result = searchService.searchName(
                " 100% 특수_맵\n테스트 ",
                PageRequest.of(0, 20)
        );

        assertEquals(List.of(expected.getUuid()), result.getContent().stream()
                .map(SimpleMapInfo::uuid)
                .toList());
    }

    @Test
    void requiresEverySelectedGenre() {
        EscapeMap allGenres = createMap(
                "990003",
                "퍼즐 스토리 맵",
                List.of(Genre.PUZZLE, Genre.STORY)
        );
        EscapeMap onlyPuzzle = createMap(
                "990004",
                "퍼즐 전용 맵",
                List.of(Genre.PUZZLE)
        );
        escapeMapRepository.saveAllAndFlush(List.of(allGenres, onlyPuzzle));

        SearchCategoryRequest request = new SearchCategoryRequest(
                null,
                null,
                null,
                null,
                List.of(Genre.PUZZLE, Genre.STORY)
        );

        Page<SimpleMapInfo> result = searchService.searchCategory(
                request,
                PageRequest.of(0, 20)
        );

        assertEquals(List.of(allGenres.getUuid()), result.getContent().stream()
                .map(SimpleMapInfo::uuid)
                .toList());
    }

    @Test
    void dedupesMultipleMapsFromSameCreatorIntoOneResult() {
        EscapeMap firstMap = createMap(
                "990005",
                "제작자의 첫 맵",
                "중복 제작자",
                List.of(Genre.PUZZLE)
        );
        EscapeMap secondMap = createMap(
                "990006",
                "제작자의 두번째 맵",
                "중복 제작자",
                List.of(Genre.PUZZLE)
        );
        escapeMapRepository.saveAllAndFlush(List.of(firstMap, secondMap));

        Page<SimpleCreatorInfo> result = searchService.searchCreator(
                "중복 제작자",
                PageRequest.of(0, 20)
        );

        assertEquals(1, result.getTotalElements());
        assertEquals("중복 제작자", result.getContent().get(0).creator());
    }

    private EscapeMap createMap(String code, String title, List<Genre> genres) {
        return createMap(code, title, "검색 테스트 제작자", genres);
    }

    private EscapeMap createMap(String code, String title, String creator, List<Genre> genres) {
        return EscapeMap.create(
                code,
                Quality.GOOD,
                Difficulty.NORMAL,
                Playtime.TIME_30M,
                title,
                null,
                1,
                creator,
                Language.KOREA,
                genres,
                Licence.BLANK,
                null,
                null
        );
    }
}
