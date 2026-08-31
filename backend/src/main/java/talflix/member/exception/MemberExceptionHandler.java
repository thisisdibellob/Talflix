package talflix.member.exception;

import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.server.ResponseStatusException;

@RestControllerAdvice
public class MemberExceptionHandler {

    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<MemberErrorResponse> handleResponseStatusException(
            ResponseStatusException exception
    ) {
        return ResponseEntity.status(exception.getStatusCode())
                .headers(exception.getHeaders())
                .body(new MemberErrorResponse(exception.getReason()));
    }

    @ExceptionHandler(LoginRateLimitExceededException.class)
    public ResponseEntity<RateLimitErrorResponse> handleLoginRateLimit(
            LoginRateLimitExceededException exception
    ) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(exception.getRetryAfterSeconds()))
                .body(new RateLimitErrorResponse(
                        exception.getMessage(),
                        exception.getRetryAfterSeconds()
                ));
    }

    @ExceptionHandler(PasswordResetRateLimitExceededException.class)
    public ResponseEntity<RateLimitErrorResponse> handlePasswordResetRateLimit(
            PasswordResetRateLimitExceededException exception
    ) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(exception.getRetryAfterSeconds()))
                .body(new RateLimitErrorResponse(
                        exception.getMessage(),
                        exception.getRetryAfterSeconds()
                ));
    }

    @ExceptionHandler(SignupRateLimitExceededException.class)
    public ResponseEntity<RateLimitErrorResponse> handleSignupRateLimit(
            SignupRateLimitExceededException exception
    ) {
        return ResponseEntity.status(HttpStatus.TOO_MANY_REQUESTS)
                .header(HttpHeaders.RETRY_AFTER, String.valueOf(exception.getRetryAfterSeconds()))
                .body(new RateLimitErrorResponse(
                        exception.getMessage(),
                        exception.getRetryAfterSeconds()
                ));
    }

    public record RateLimitErrorResponse(
            String message,
            long retryAfterSeconds
    ) {
    }

    public record MemberErrorResponse(String message) {
    }
}
