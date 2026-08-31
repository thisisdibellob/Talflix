package talflix.home.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

@Component
@Slf4j
@RequiredArgsConstructor
public class HomeCacheScheduler {

    private final HomeService homeService;

    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    public void refreshHomeCache() {
        homeService.refreshHomeCache();
        log.info("[SCHEDULER] Home cache refreshed");
    }
}
