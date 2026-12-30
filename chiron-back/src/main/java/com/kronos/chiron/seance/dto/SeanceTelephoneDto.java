package com.kronos.chiron.seance.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.LocalDateTime;
import java.util.List;

public record SeanceTelephoneDto(@NotBlank @Size(max = 80) String cle, @Size(max = 255) String titre,
        LocalDateTime commenceeLe, Long salleId, Integer courant,
        @NotNull @Size(max = 60) @Valid List<ExerciceTelephoneDto> exercices) {
}
