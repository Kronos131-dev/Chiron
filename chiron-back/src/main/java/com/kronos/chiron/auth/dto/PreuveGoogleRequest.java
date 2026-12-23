package com.kronos.chiron.auth.dto;

import jakarta.validation.constraints.NotBlank;

public record PreuveGoogleRequest(@NotBlank String code, @NotBlank String verificateur) {
}
