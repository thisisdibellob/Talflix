package talflix.home.controller;

import lombok.RequiredArgsConstructor;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import talflix.home.dto.HomeMapsResponse;
import talflix.home.service.HomeService;

import java.util.List;

@RestController
@RequiredArgsConstructor
@RequestMapping("/api/home")
public class HomeController {

    HomeService homeService;

    @GetMapping
    public List<HomeMapsResponse> getHomeInfo() {
        return homeService.getHomeMaps();
    }
}
