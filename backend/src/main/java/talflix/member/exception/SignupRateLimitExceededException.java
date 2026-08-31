package talflix.member.exception;

public class SignupRateLimitExceededException extends RuntimeException {

    private final long retryAfterSeconds;

    public SignupRateLimitExceededException(long retryAfterSeconds) {
        super("회원가입 인증 메일 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.");
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
