package talflix.member.exception;

public class PasswordResetRateLimitExceededException extends RuntimeException {

    private final long retryAfterSeconds;

    public PasswordResetRateLimitExceededException(long retryAfterSeconds) {
        super("비밀번호 재설정 요청이 너무 많습니다. 잠시 후 다시 시도해 주세요.");
        this.retryAfterSeconds = retryAfterSeconds;
    }

    public long getRetryAfterSeconds() {
        return retryAfterSeconds;
    }
}
