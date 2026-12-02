package talflix.csvupload.sheet;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;
import talflix.escapemap.service.MapDetailCache;
import talflix.home.service.HomeService;
import talflix.recommend.service.MapCatalogProvider;

import java.util.Objects;

/**
 * 구글 시트 '설정' 탭의 반영버전이 바뀌었을 때만 시트 전체를 DB에 반영한다.
 * 작성 중인 내용이 반영되지 않도록, 작업을 마친 뒤 반영버전 숫자를 올리는 방식이다.
 */
@Slf4j
@Component
@ConditionalOnProperty(name = "talflix.escape-map.sheet.enabled", havingValue = "true")
public class EscapeMapSheetSyncScheduler {

    // 마지막으로 반영에 성공한 버전. 서버를 재시작해도 같은 버전을 다시 반영하지 않도록 Valkey에 저장한다
    static final String APPLIED_VERSION_KEY = "escape-map:sheet:applied-version";

    private final EscapeMapSheetSyncService sheetSyncService;
    private final RedisTemplate<String, String> redisTemplate;
    private final HomeService homeService;
    private final MapDetailCache mapDetailCache;
    private final MapCatalogProvider mapCatalogProvider;

    // 데이터 오류로 실패한 버전. 같은 버전으로 매분 재시도하지 않고, 버전이 바뀌면 다시 시도한다
    private String lastFailedVersion;
    private boolean blankVersionWarned;

    public EscapeMapSheetSyncScheduler(
            EscapeMapSheetSyncService sheetSyncService,
            RedisTemplate<String, String> redisTemplate,
            HomeService homeService,
            MapDetailCache mapDetailCache,
            MapCatalogProvider mapCatalogProvider,
            @Value("${talflix.escape-map.auto-sync:false}") boolean csvAutoSync
    ) {
        // CSV 폴더 동기화와 동시에 켜면 두 출처가 서로의 값을 덮어쓰므로 기동을 막는다
        if (csvAutoSync) {
            throw new IllegalStateException(
                    "CSV 폴더 동기화(ESCAPE_MAP_AUTO_SYNC)와 구글 시트 동기화(ESCAPE_MAP_SHEET_SYNC)는 동시에 켤 수 없습니다."
            );
        }

        this.sheetSyncService = sheetSyncService;
        this.redisTemplate = redisTemplate;
        this.homeService = homeService;
        this.mapDetailCache = mapDetailCache;
        this.mapCatalogProvider = mapCatalogProvider;
    }

    @Scheduled(
            initialDelayString = "${talflix.escape-map.sheet.initial-delay:PT10S}",
            fixedDelayString = "${talflix.escape-map.sheet.poll-interval:PT1M}"
    )
    public void syncIfVersionChanged() {
        String version;

        try {
            version = sheetSyncService.readVersion();
        } catch (Exception exception) {
            log.error("구글 시트 반영버전 확인에 실패했습니다. 다음 주기에 다시 확인합니다.", exception);
            return;
        }

        if (version == null) {
            if (!blankVersionWarned) {
                log.warn("구글 시트 '설정' 탭의 반영버전 셀이 비어 있어 동기화하지 않습니다.");
                blankVersionWarned = true;
            }
            return;
        }

        blankVersionWarned = false;

        if (Objects.equals(version, lastFailedVersion)) {
            return;
        }

        try {
            if (Objects.equals(version, redisTemplate.opsForValue().get(APPLIED_VERSION_KEY))) {
                return;
            }

            log.info("구글 시트 반영버전 변경 감지. version={}", version);
            sheetSyncService.synchronize();
            redisTemplate.opsForValue().set(APPLIED_VERSION_KEY, version);
            lastFailedVersion = null;
            log.info("구글 시트 반영 완료. version={}", version);

            refreshMapCaches(version);
        } catch (IllegalStateException exception) {
            // 헤더 누락, 유효한 행 없음 등 시트 내용 문제. 시트를 고친 뒤 반영버전을 올려야 다시 시도한다
            lastFailedVersion = version;
            log.error(
                    "구글 시트 반영에 실패했습니다. 기존 DB 값은 유지됩니다. 시트를 수정한 뒤 반영버전을 올려 주세요. version={}",
                    version,
                    exception
            );
        } catch (Exception exception) {
            // 네트워크·DB·Valkey 오류 등 일시적인 문제는 다음 주기에 같은 버전으로 다시 시도한다
            log.error("구글 시트 반영 중 오류가 발생했습니다. 다음 주기에 다시 시도합니다. version={}", version, exception);
        }
    }

    // 반영한 맵이 앱에 바로 보이도록 맵 정보를 들고 있는 캐시를 모두 갱신한다.
    // DB 반영 트랜잭션이 끝난 뒤에 호출되며, 실패해도 반영을 되돌리지 않고 매일 정기 갱신 때 다시 만들어진다
    private void refreshMapCaches(String version) {
        // 맵 상세 캐시: 실패하면 내부에서 비워 두고 다음 조회 때 다시 채운다
        mapDetailCache.reloadOrInvalidate();

        // 추천 카탈로그: 비워 두면 다음 추천 요청 때 DB에서 다시 만든다
        mapCatalogProvider.invalidate();

        try {
            homeService.refreshHomeCache();
            log.info("구글 시트 반영 후 홈 캐시 갱신 완료. version={}", version);
        } catch (Exception exception) {
            log.warn("구글 시트 반영 후 홈 캐시 갱신에 실패했습니다. 다음 정기 갱신 때 반영됩니다. version={}", version, exception);
        }
    }
}
