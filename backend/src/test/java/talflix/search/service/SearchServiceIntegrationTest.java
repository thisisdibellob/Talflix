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
import talflix.search.domain.SearchNameTarget;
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
        when(mapImageService.createThumbnailUrl(anyString()))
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
                SearchNameTarget.MAP_NAME,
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

    private EscapeMap createMap(String code, String title, List<Genre> genres) {
        return EscapeMap.create(
                code,
                Quality.GOOD,
                Difficulty.NORMAL,
                Playtime.TIME_30M,
                title,
                null,
                1,
                "검색 테스트 제작자",
                Language.KOREA,
                genres,
                Licence.BLANK,
                null,
                null
        );
    }
}
