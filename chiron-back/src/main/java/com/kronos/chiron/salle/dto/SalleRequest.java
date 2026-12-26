package com.kronos.chiron.salle.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record SalleRequest(@NotBlank @Size(max = 80) String nom) {
}
