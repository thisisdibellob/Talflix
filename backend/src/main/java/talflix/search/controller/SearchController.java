package talflix.search.controller;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.Size;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import talflix.escapemap.domain.type.Difficulty;
import talflix.escapemap.domain.type.Genre;
import talflix.escapemap.domain.type.Playtime;
import talflix.escapemap.domain.type.Quality;
import talflix.escapemap.dto.SimpleMapInfo;
import talflix.member.security.MemberPrincipal;
import talflix.search.domain.SearchOrigin;
import talflix.search.domain.SimpleCreatorInfo;
import talflix.search.dto.SearchCategoryRequest;
import talflix.search.service.SearchLogService;
import talflix.search.service.SearchService;

import java.util.List;
import java.util.UUID;
import java.util.function.Consumer;

@Slf4j
@RestController
@RequestMapping("/api/search")
@RequiredArgsConstructor
public class SearchController {

    private final SearchService searchService;
    private final SearchLogService searchLogService;

    // /api/search/name?name=모험&page=0&size=20
    @GetMapping("/name")
    public Page<SimpleMapInfo> searchName(
            @AuthenticationPrincipal MemberPrincipal principal,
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
        Page<SimpleMapInfo> result = searchService.searchName(name, PageRequest.of(page, size));
        // 첫 페이지만 새 검색으로 본다. 이후 페이지는 무한 스크롤 요청이다.
        if (page == 0) {
            recordSafely(principal, memberUuid ->
                    searchLogService.recordSearch(memberUuid, name, result.getTotalElements()));
        }
        return result;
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
            @AuthenticationPrincipal MemberPrincipal principal,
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
        Page<SimpleMapInfo> result = searchService.searchCategory(request, PageRequest.of(page, size));
        // 이름 검색과 마찬가지로 첫 페이지만 새 검색으로 본다.
        if (page == 0 && !request.genres().isEmpty()) {
            recordSafely(principal, memberUuid ->
                    searchLogService.recordGenres(memberUuid, request.genres()));
        }
        return result;
    }

    // 제작자 검색은 기록하지 않는다. 앱이 맵 이름 검색과 항상 함께 보내므로
    // 둘 다 기록하면 텍스트 검색 한 번이 두 번으로 집계된다.

    /** 검색 기록은 부가 기능이라, 기록에 실패해도 검색 응답은 실패시키지 않는다. */
    private void recordSafely(MemberPrincipal principal, Consumer<UUID> recorder) {
        if (principal == null) {
            return;
        }
        try {
            recorder.accept(principal.memberId());
        } catch (RuntimeException e) {
            log.warn("Failed to record search history for member {}", principal.memberId(), e);
        }
    }
}
