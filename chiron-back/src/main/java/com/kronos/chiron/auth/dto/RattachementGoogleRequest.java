package com.kronos.chiron.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;

public record RattachementGoogleRequest(@NotNull @Valid PreuveGoogleRequest preuve, @NotBlank String username,
        @NotBlank String password) {
}
