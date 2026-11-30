package talflix.home.controller;

import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import talflix.home.dto.CategoryInfo;
import talflix.member.security.MemberPrincipal;
import talflix.recommend.service.HomeRecommendService;
import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import talflix.home.dto.HomeResponse;
import talflix.home.service.HomeService;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/home")
public class HomeController {

    private final HomeService homeService;
    private final HomeRecommendService homeRecommendService;

    @GetMapping
    public HomeResponse getHomeInfo() {
        return homeService.getHomeMaps();
    }

    @GetMapping("/recommend")
    public ResponseEntity<CategoryInfo> getRecommendInfo(@AuthenticationPrincipal MemberPrincipal principal) {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.noStore())
                .body(homeRecommendService.getRecommendCategory(principal.memberId()));
    }
}
