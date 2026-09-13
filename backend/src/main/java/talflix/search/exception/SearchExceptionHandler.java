package talflix.search.exception;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.core.Ordered;
import org.springframework.core.annotation.Order;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.HandlerMethodValidationException;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import talflix.search.controller.SearchController;

@RestControllerAdvice(assignableTypes = SearchController.class)
@Order(Ordered.HIGHEST_PRECEDENCE)
public class SearchExceptionHandler {

    @ExceptionHandler(HandlerMethodValidationException.class)
    public ResponseEntity<SearchErrorResponse> handleValidation(
            HandlerMethodValidationException exception
    ) {
        String message = exception.getAllErrors().stream()
                .map(error -> error.getDefaultMessage())
                .filter(value -> value != null && !value.isBlank())
                .findFirst()
                .orElse("검색 요청 값이 올바르지 않습니다.");

        return badRequest(message);
    }

    @ExceptionHandler(MethodArgumentTypeMismatchException.class)
    public ResponseEntity<SearchErrorResponse> handleTypeMismatch(
            MethodArgumentTypeMismatchException exception
    ) {
        return badRequest("검색 조건 값이 올바르지 않습니다: " + exception.getName());
    }

    private ResponseEntity<SearchErrorResponse> badRequest(String message) {
        return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                .body(new SearchErrorResponse("INVALID_SEARCH_PARAMETER", message));
    }

    public record SearchErrorResponse(String code, String message) {
    }
}
