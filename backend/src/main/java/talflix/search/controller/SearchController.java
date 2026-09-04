package talflix.search.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.web.PageableDefault;
import org.springframework.web.bind.annotation.*;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.search.domain.SearchNameTarget;
import talflix.search.dto.SearchCategoryRequest;
import talflix.search.service.SearchService;

@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;

    // /api/search/name?name=모험&target=MAP_NAME&page=0&size=20
    @GetMapping("/name")
    public Page<SimpleMapInfo> searchName(
            @RequestParam String name,
            @RequestParam SearchNameTarget target,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return searchService.searchName(name, target, pageable);
    }

    @GetMapping("/category")
    public Page<SimpleMapInfo> searchCategory(
            @ModelAttribute SearchCategoryRequest request,
            @PageableDefault(size = 20) Pageable pageable
    ) {
        return searchService.searchCategory(request, pageable);
    }
}
