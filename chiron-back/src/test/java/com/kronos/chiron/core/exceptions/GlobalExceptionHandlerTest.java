package com.kronos.chiron.core.exceptions;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.util.Map;
import java.util.NoSuchElementException;

import static org.assertj.core.api.Assertions.assertThat;

class GlobalExceptionHandlerTest {

    private final GlobalExceptionHandler gestionnaire = new GlobalExceptionHandler();

    @Test
    void handleBadRequest_exceptionWithoutMessage_stillAnswers() {
        ResponseEntity<Map<String, String>> reponse = gestionnaire.handleBadRequest(new IllegalArgumentException());

        assertThat(reponse.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST);
        assertThat(reponse.getBody()).containsEntry("error", "Bad Request");
    }

    @Test
    void handleNotFound_exceptionWithAMessage_passesItOn() {
        ResponseEntity<Map<String, String>> reponse = gestionnaire
                .handleNotFound(new NoSuchElementException("Séance absente"));

        assertThat(reponse.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND);
        assertThat(reponse.getBody()).containsEntry("error", "Séance absente");
    }
}
