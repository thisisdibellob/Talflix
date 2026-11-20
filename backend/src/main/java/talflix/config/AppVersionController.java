package talflix.config;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

import static org.springframework.http.HttpStatus.BAD_REQUEST;

@RestController
@RequestMapping("/api/app-version")
public class AppVersionController {

    private final AppVersionResponse androidVersion;
    private final AppVersionResponse iosVersion;

    public AppVersionController(
            @Value("${talflix.app-version.android.latest-version}") String latestVersion,
            @Value("${talflix.app-version.android.latest-build}") int latestBuild,
            @Value("${talflix.app-version.android.minimum-build}") int minimumBuild,
            @Value("${talflix.app-version.android.store-url}") String storeUrl,
            @Value("${talflix.app-version.android.web-store-url}") String webStoreUrl,
            @Value("${talflix.app-version.android.message}") String message,
            @Value("${talflix.app-version.ios.latest-version}") String iosLatestVersion,
            @Value("${talflix.app-version.ios.latest-build}") int iosLatestBuild,
            @Value("${talflix.app-version.ios.minimum-build}") int iosMinimumBuild,
            @Value("${talflix.app-version.ios.store-url}") String iosStoreUrl,
            @Value("${talflix.app-version.ios.web-store-url}") String iosWebStoreUrl,
            @Value("${talflix.app-version.ios.message}") String iosMessage
    ) {
        this.androidVersion = new AppVersionResponse(
                latestVersion,
                latestBuild,
                minimumBuild,
                storeUrl,
                webStoreUrl,
                message
        );
        this.iosVersion = new AppVersionResponse(
                iosLatestVersion,
                iosLatestBuild,
                iosMinimumBuild,
                iosStoreUrl,
                iosWebStoreUrl,
                iosMessage
        );
    }

    @GetMapping
    public AppVersionResponse getAppVersion(
            @RequestParam(defaultValue = "android") String platform
    ) {
        return switch (platform.toLowerCase(Locale.ROOT)) {
            case "android" -> androidVersion;
            case "ios" -> iosVersion;
            default -> throw new ResponseStatusException(BAD_REQUEST, "지원하지 않는 플랫폼입니다.");
        };
    }

    public record AppVersionResponse(
            String latestVersion,
            int latestBuild,
            int minimumBuild,
            String storeUrl,
            String webStoreUrl,
            String message
    ) {
    }
}
