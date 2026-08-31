package talflix.member.exception;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import static org.junit.jupiter.api.Assertions.assertEquals;

class MemberExceptionHandlerTest {

    @Test
    void returnsTooManyRequestsWithRetryAfter() {
        MemberExceptionHandler handler = new MemberExceptionHandler();

        ResponseEntity<MemberExceptionHandler.RateLimitErrorResponse> response =
                handler.handleLoginRateLimit(new LoginRateLimitExceededException(421));

        assertEquals(HttpStatus.TOO_MANY_REQUESTS, response.getStatusCode());
        assertEquals("421", response.getHeaders().getFirst(HttpHeaders.RETRY_AFTER));
        assertEquals(421, response.getBody().retryAfterSeconds());
    }
}
