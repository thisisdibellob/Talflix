package talflix.escapemap.domain.type;

/**
 * 요청을 보낸 앱 플랫폼.
 */
public enum ClientPlatform {
    IOS,
    ANDROID;

    public static final String HEADER_NAME = "X-Client-Platform";

    public static ClientPlatform fromHeader(String headerValue) {
        if (headerValue != null && "ios".equalsIgnoreCase(headerValue.trim())) {
            return IOS;
        }
        return ANDROID;
    }
}
