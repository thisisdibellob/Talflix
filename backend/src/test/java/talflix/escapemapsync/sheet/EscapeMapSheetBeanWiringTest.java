package talflix.escapemapsync.sheet;

import org.junit.jupiter.api.Test;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.data.redis.core.RedisTemplate;
import talflix.escapemap.service.MapDetailCache;
import talflix.escapemapsync.service.EscapeMapSyncService;
import talflix.home.service.HomeService;
import talflix.recommend.service.MapCatalogProvider;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;

/**
 * 시트 동기화를 켰을 때 Spring이 관련 빈을 실제로 만들 수 있는지 확인한다.
 * 단위 테스트는 생성자를 직접 호출하므로, 생성자 선택 같은 빈 생성 문제는 여기서만 잡힌다.
 * (구글 인증 키가 필요한 GoogleSheetClient와 다른 모듈의 빈은 목으로 대신한다)
 */
class EscapeMapSheetBeanWiringTest {

    @SuppressWarnings("unchecked")
    private final ApplicationContextRunner runner = new ApplicationContextRunner()
            .withPropertyValues(
                    "talflix.escape-map.sheet.enabled=true",
                    "talflix.escape-map.sheet.spreadsheet-id=sheet-id"
            )
            .withBean(GoogleSheetClient.class, () -> mock(GoogleSheetClient.class))
            .withBean(EscapeMapSyncService.class, () -> mock(EscapeMapSyncService.class))
            .withBean(RedisTemplate.class, () -> mock(RedisTemplate.class))
            .withBean(HomeService.class, () -> mock(HomeService.class))
            .withBean(MapDetailCache.class, () -> mock(MapDetailCache.class))
            .withBean(MapCatalogProvider.class, () -> mock(MapCatalogProvider.class))
            .withUserConfiguration(
                    EscapeMapSheetResultWriter.class,
                    EscapeMapSheetSyncService.class,
                    EscapeMapSheetSyncScheduler.class
            );

    @Test
    void createsSheetSyncBeansWhenEnabled() {
        runner.run(context -> {
            assertThat(context).hasNotFailed();
            assertThat(context).hasSingleBean(EscapeMapSheetResultWriter.class);
            assertThat(context).hasSingleBean(EscapeMapSheetSyncService.class);
            assertThat(context).hasSingleBean(EscapeMapSheetSyncScheduler.class);
        });
    }
}
