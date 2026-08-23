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

    @Scheduled(cron = "0 0 4 * * *", zone = "Asia/Seoul")
    public void refreshHomeCacheAt4AM() {
        homeService.refreshHomeCache();
        log.info("[SCHEDULER] Home cache refreshed at 04:00 (Asia/Seoul)");
    }
}

