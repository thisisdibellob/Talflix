package talflix.recommend.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import talflix.activity.repository.MapDownloadRepository;
import talflix.escapemap.repository.EscapeMapRepository;
import talflix.recommend.RecommendProperties;
import talflix.recommend.domain.CatalogMap;
import talflix.recommend.domain.MapCatalog;

/**
 * 전체 맵의 속성과 인기 점수를 메모리에 보관한다.
 * 하루 한 번 새로 만들고, 구글 시트 동기화로 맵이 바뀌면 다음 요청에서 다시 만든다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MapCatalogProvider {

    private final EscapeMapRepository escapeMapRepository;
    private final MapDownloadRepository mapDownloadRepository;
    private final RecommendProperties properties;

    private volatile MapCatalog catalog;

    /** DB 커넥션을 쥔 채로 기다리지 않도록, 트랜잭션 밖에서 호출해야 한다. */
    public MapCatalog get() {
        MapCatalog current = catalog;
        return current != null ? current : loadIfAbsent();
    }

    public synchronized void invalidate() {
        catalog = null;
    }

    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    public synchronized void refresh() {
        catalog = load();
        log.info("[SCHEDULER] Recommend catalog refreshed: maps={}", catalog.maps().size());
    }

    private synchronized MapCatalog loadIfAbsent() {
        if (catalog == null) {
            catalog = load();
        }
        return catalog;
    }

    private MapCatalog load() {
        return new MapCatalog(
                escapeMapRepository.findAll().stream().map(CatalogMap::from).toList(),
                mapDownloadRepository.countLikeRates(),
                properties
        );
    }
}
