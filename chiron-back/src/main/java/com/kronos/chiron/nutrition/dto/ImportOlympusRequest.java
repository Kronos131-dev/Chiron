package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;

public record ImportOlympusRequest(@NotBlank String pseudo, @NotBlank String motDePasse) {
}
