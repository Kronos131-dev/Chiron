package com.kronos.chiron.seance.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record CommandeSeanceRequest(@NotBlank @Size(max = 600) String phrase, Integer courant,
        @NotNull @Size(max = 60) @Valid List<ExerciceEnCoursDto> exercices, @Size(max = 300) String conseil,
        @Size(max = 5) String langue, Long salleId) {
}
