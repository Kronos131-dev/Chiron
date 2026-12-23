package com.kronos.chiron.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record DepartGoogleRequest(@NotBlank String defi, boolean natif) {
}
