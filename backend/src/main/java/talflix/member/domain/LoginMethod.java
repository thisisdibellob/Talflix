package talflix.member.domain;

/** 회원이 로그인에 쓸 수 있는 수단. 선언 순서가 응답 순서다. */
public enum LoginMethod {
    PASSWORD,
    GOOGLE,
    APPLE;

    public static LoginMethod from(OAuthProvider provider) {
        return switch (provider) {
            case GOOGLE -> GOOGLE;
            case APPLE -> APPLE;
        };
    }
}
