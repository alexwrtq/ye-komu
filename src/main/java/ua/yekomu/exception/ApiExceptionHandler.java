/**
 * OWNER: DEV 1 — Backend
 * TASK: BE-01 / BE-05
 * STATUS: PARTIAL
 * RESPONSIBILITIES: Map 501 and input errors; TODO add domain errors after services exist.
 * DEPENDENCIES: NotImplementedException; Bean Validation.
 * ACCEPTANCE CRITERIA: Consistent errors; no stack traces or internal exception text in responses.
 */
package ua.yekomu.exception;

import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;

@RestControllerAdvice
public class ApiExceptionHandler {
    @ExceptionHandler(NotImplementedException.class)
    public ResponseEntity<Map<String, Object>> handleNotImplemented(NotImplementedException exception) {
        return error(501, "not_implemented", exception.getMessage(), List.of());
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, Object>> handleValidation(MethodArgumentNotValidException exception) {
        List<Map<String, String>> details = exception.getBindingResult().getFieldErrors().stream()
                .map(field -> Map.of("field", field.getField(), "message",
                        String.valueOf(field.getDefaultMessage()), "code", "invalid_value"))
                .toList();
        return error(400, "validation_error", "Request validation failed", details);
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MethodArgumentTypeMismatchException.class})
    public ResponseEntity<Map<String, Object>> handleMalformedInput(Exception exception) {
        return error(400, "invalid_request", "Malformed request body or parameter", List.of());
    }

    // TODO BE-05: map identity, permission, missing resource and conflict errors to 401/403/404/409.
    // TODO BE-05: log unexpected errors centrally and return a sanitized 500 response.
    private ResponseEntity<Map<String, Object>> error(int status, String code, String message,
                                                    List<Map<String, String>> details) {
        return ResponseEntity.status(status).body(Map.of("error", Map.of(
                "code", code, "message", message, "details", details)));
    }
}
