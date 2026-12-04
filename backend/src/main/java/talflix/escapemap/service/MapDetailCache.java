package talflix.escapemap.service;

import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import talflix.escapemap.dto.CachedMapDetail;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/**
 * 전체 맵의 상세 정보를 서버 메모리에 보관한다. 서버가 한 대라는 전제이며,
 * 여러 대가 되면 서버마다 값이 달라지므로 Redis로 옮겨야 한다.
 *
 * <p>DB를 읽고 캐시에 넣는 과정은 한 번에 하나씩만 실행해서, 먼저 읽은 오래된 값이
 * 나중 값을 덮어쓰지 않게 한다. 조회는 잠금 없이 동작한다.
 *
 * <p>잠금을 쥔 채 DB 커넥션을 얻으므로, 반드시 트랜잭션 밖에서 호출해야 한다.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class MapDetailCache {

    private final MapDetailReader mapDetailReader;

    /** 아직 채우지 않았으면 null이다. */
    private volatile Map<UUID, CachedMapDetail> maps;

    /** 캐시에 없으면 DB에서 찾는다. 다른 곳에서 DB에 추가한 맵도 조회되게 하기 위함이다. */
    public Optional<CachedMapDetail> find(UUID mapId) {
        CachedMapDetail cached = loaded().get(mapId);
        return cached != null ? Optional.of(cached) : refresh(mapId);
    }

    public Collection<CachedMapDetail> findAll() {
        return loaded().values();
    }

    /** 맵 하나를 DB에서 다시 읽는다. 커밋이 끝난 뒤에 호출해야 한다. */
    public synchronized Optional<CachedMapDetail> refresh(UUID mapId) {
        Optional<CachedMapDetail> detail = mapDetailReader.read(mapId);
        if (maps != null) {
            detail.ifPresentOrElse(
                    value -> maps.put(mapId, value),
                    () -> maps.remove(mapId)
            );
        }
        return detail;
    }

    /** 실패하면 기존 캐시를 그대로 쓴다. */
    @Scheduled(cron = "${server-update-time}", zone = "Asia/Seoul")
    public synchronized void reload() {
        List<CachedMapDetail> details = mapDetailReader.readAll();
        Map<UUID, CachedMapDetail> loaded = new ConcurrentHashMap<>();
        details.forEach(detail -> loaded.put(detail.uuid(), detail));
        maps = loaded;
        log.info("[MAP DETAIL CACHE] Reloaded: maps={}", loaded.size());
    }

    /** 서버 시작과 구글 시트 동기화 직후에 미리 채운다. 실패하면 비워서 다음 조회가 다시 채우게 한다. */
    @EventListener(ApplicationReadyEvent.class)
    public synchronized void reloadOrInvalidate() {
        try {
            reload();
        } catch (RuntimeException exception) {
            maps = null;
            log.warn("[MAP DETAIL CACHE] Reload failed; loading on next request", exception);
        }
    }

    private Map<UUID, CachedMapDetail> loaded() {
        Map<UUID, CachedMapDetail> current = maps;
        return current != null ? current : loadIfAbsent();
    }

    private synchronized Map<UUID, CachedMapDetail> loadIfAbsent() {
        if (maps == null) {
            reload();
        }
        return maps;
    }
}
