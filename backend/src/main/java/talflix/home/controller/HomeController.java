package talflix.home.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import talflix.home.dto.CategoryInfo;
import talflix.home.dto.HomeResponse;
import talflix.home.service.HomeService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/home")
public class HomeController {

    private final HomeService homeService;

    @GetMapping
    public HomeResponse getHomeInfo() {
        return homeService.getHomeMaps();
    }
}
