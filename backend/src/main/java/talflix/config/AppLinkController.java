package talflix.config;

import com.fasterxml.jackson.annotation.JsonProperty;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.Arrays;
import java.util.List;

@RestController
public class AppLinkController {

    private static final String HANDLE_ALL_URLS = "delegate_permission/common.handle_all_urls";

    private final String packageName;
    private final List<String> certificateFingerprints;
    private final String appleAppId;

    public AppLinkController(
            @Value("${talflix.app-links.android.package-name}") String packageName,
            @Value("${talflix.app-links.android.sha256-fingerprints}") String fingerprints,
            @Value("${talflix.app-links.ios.team-id}") String appleTeamId,
            @Value("${talflix.app-links.ios.bundle-id}") String appleBundleId
    ) {
        this.packageName = packageName;
        this.certificateFingerprints = Arrays.stream(fingerprints.split(","))
                .map(String::trim)
                .filter(fingerprint -> !fingerprint.isEmpty())
                .toList();
        this.appleAppId = appleTeamId + "." + appleBundleId;
    }

    @GetMapping(value = "/.well-known/assetlinks.json", produces = MediaType.APPLICATION_JSON_VALUE)
    public List<AssetLinkStatement> assetLinks() {
        AssetLinkTarget target = new AssetLinkTarget(
                "android_app",
                packageName,
                certificateFingerprints
        );
        return List.of(new AssetLinkStatement(List.of(HANDLE_ALL_URLS), target));
    }

    @GetMapping(
            value = "/.well-known/apple-app-site-association",
            produces = MediaType.APPLICATION_JSON_VALUE
    )
    public AppleAppSiteAssociation appleAppSiteAssociation() {
        AppleAppLinkDetail detail = new AppleAppLinkDetail(
                appleAppId,
                List.of("/post", "/post/*", "/password-reset", "/email-verification")
        );
        return new AppleAppSiteAssociation(
                new AppleAppLinks(List.of(), List.of(detail))
        );
    }

    public record AssetLinkStatement(
            List<String> relation,
            AssetLinkTarget target
    ) {
    }

    public record AssetLinkTarget(
            String namespace,
            @JsonProperty("package_name") String packageName,
            @JsonProperty("sha256_cert_fingerprints") List<String> certificateFingerprints
    ) {
    }

    public record AppleAppSiteAssociation(AppleAppLinks applinks) {
    }

    public record AppleAppLinks(
            List<String> apps,
            List<AppleAppLinkDetail> details
    ) {
    }

    public record AppleAppLinkDetail(
            @JsonProperty("appID") String appId,
            List<String> paths
    ) {
    }
}
