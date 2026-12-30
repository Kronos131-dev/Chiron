package com.kronos.chiron.seance.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SerieTelephoneDto(@NotBlank @Size(max = 60) String id, Double poids, Integer reps, boolean faite) {
}
