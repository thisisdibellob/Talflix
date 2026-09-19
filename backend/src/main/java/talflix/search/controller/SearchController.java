package talflix.search.controller;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.web.bind.annotation.*;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.search.domain.SearchOrigin;
import talflix.search.domain.SimpleCreatorInfo;
import talflix.search.dto.SearchCategoryRequest;
import talflix.search.service.SearchService;

import java.util.List;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    // /api/search/name?name=모험&page=0&size=20
    @GetMapping("/name")
    public Page<SimpleMapInfo> searchName(
            @RequestParam
            @Size(max = 100, message = "검색어는 100자 이하여야 합니다.")
            String name,
            @RequestParam(defaultValue = "0")
            @Min(value = 0, message = "page는 0 이상이어야 합니다.")
            int page,
            @RequestParam(defaultValue = "20")
            @Min(value = 1, message = "size는 1 이상이어야 합니다.")
            @Max(value = 20, message = "size는 20 이하여야 합니다.")
            int size
    ) {
        return searchService.searchName(name, PageRequest.of(page, size));
    }

    @GetMapping("/creator")
    public Page<SimpleCreatorInfo> searchCreator(
            @RequestParam
            @Size(max = 100, message = "검색어는 100자 이하여야 합니다.")
            String creator,
            @RequestParam(defaultValue = "0")
            @Min(value = 0, message = "page는 0 이상이어야 합니다.")
            int page,
            @RequestParam(defaultValue = "20")
            @Min(value = 1, message = "size는 1 이상이어야 합니다.")
            @Max(value = 20, message = "size는 20 이하여야 합니다.")
            int size
    ) {
        return searchService.searchCreator(creator, PageRequest.of(page, size));
    }

    @GetMapping("/category")
    public Page<SimpleMapInfo> searchCategory(
            @RequestParam(required = false) Quality quality,
            @RequestParam(required = false) Difficulty difficulty,
            @RequestParam(required = false) Playtime playtime,
            @RequestParam(required = false) SearchOrigin origin,
            @RequestParam(required = false) List<Genre> genres,
            @RequestParam(defaultValue = "0")
            @Min(value = 0, message = "page는 0 이상이어야 합니다.")
            int page,
            @RequestParam(defaultValue = "20")
            @Min(value = 1, message = "size는 1 이상이어야 합니다.")
            @Max(value = 20, message = "size는 20 이하여야 합니다.")
            int size
    ) {
        SearchCategoryRequest request = new SearchCategoryRequest(
                quality,
                difficulty,
                playtime,
                origin,
                genres
        );
        return searchService.searchCategory(request, PageRequest.of(page, size));
    }
}
