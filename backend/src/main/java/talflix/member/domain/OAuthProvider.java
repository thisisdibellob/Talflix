package talflix.member.domain;

import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;

public enum OAuthProvider {
    GOOGLE("Google"),
    APPLE("Apple");

    private final String displayName;

    OAuthProvider(String displayName) {
        this.displayName = displayName;
    }

    /** 사용자에게 보여줄 제공자 이름. */
    public String displayName() {
        return displayName;
    }

    public static OAuthProvider fromPath(String value) {
        try {
            return valueOf(value.trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException | NullPointerException exception) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "지원하지 않는 로그인 제공자입니다.");
        }
    }
}
