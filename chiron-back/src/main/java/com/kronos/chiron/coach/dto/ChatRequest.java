package com.kronos.chiron.coach.dto;

import jakarta.validation.constraints.Size;

public record ChatRequest(@Size(max = 8000) String message, Long conversationId, String language, String seance,
        @Size(max = 60) String cle) {
}
