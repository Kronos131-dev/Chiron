package com.kronos.chiron.core.exceptions;

import com.kronos.chiron.coach.agent.AiUnavailableException;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.validation.FieldError;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.bind.MethodArgumentNotValidException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;

import java.util.Map;
import java.util.NoSuchElementException;
import java.util.stream.Collectors;

@RestControllerAdvice
@Slf4j
public class GlobalExceptionHandler {

    @ExceptionHandler(ErrorResponseException.class)
    public ResponseEntity<Map<String, String>> handleErrorResponse(ErrorResponseException ex) {
        String detail = ex.getBody().getDetail();
        return ResponseEntity.status(ex.getStatusCode())
                .body(Map.of("error", detail != null ? detail : ex.getMessage()));
    }

    @ExceptionHandler(MethodArgumentNotValidException.class)
    public ResponseEntity<Map<String, String>> handleValidation(MethodArgumentNotValidException ex) {
        String detail = ex.getBindingResult().getFieldErrors().stream()
                .map(GlobalExceptionHandler::describe)
                .collect(Collectors.joining(", "));
        return ResponseEntity.badRequest().body(Map.of("error", detail));
    }

    @ExceptionHandler(AiUnavailableException.class)
    public ResponseEntity<Map<String, String>> handleAiUnavailable(AiUnavailableException ex) {
        return repondre(HttpStatus.SERVICE_UNAVAILABLE, ex);
    }

    @ExceptionHandler(NoSuchElementException.class)
    public ResponseEntity<Map<String, String>> handleNotFound(NoSuchElementException ex) {
        return repondre(HttpStatus.NOT_FOUND, ex);
    }

    @ExceptionHandler(IllegalArgumentException.class)
    public ResponseEntity<Map<String, String>> handleBadRequest(IllegalArgumentException ex) {
        return repondre(HttpStatus.BAD_REQUEST, ex);
    }

    @ExceptionHandler(SecurityException.class)
    public ResponseEntity<Map<String, String>> handleForbidden(SecurityException ex) {
        return repondre(HttpStatus.FORBIDDEN, ex);
    }

    // WHY: beaucoup d'exceptions de la JVM n'ont pas de message, et Map.of refuse une valeur nulle.
    // Le gestionnaire échouait alors à son tour et rendait un 500 sans rapport avec la cause.
    private static ResponseEntity<Map<String, String>> repondre(HttpStatus statut, RuntimeException ex) {
        log.warn("REPONSE_EN_ERREUR statut={}", statut.value(), ex);
        String message = ex.getMessage() != null ? ex.getMessage() : statut.getReasonPhrase();
        return ResponseEntity.status(statut).body(Map.of("error", message));
    }

    private static String describe(FieldError error) {
        return error.getField() + " : " + error.getDefaultMessage();
    }
}
