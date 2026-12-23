package com.kronos.chiron.auth.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

public record InscriptionGoogleRequest(@NotNull @Valid PreuveGoogleRequest preuve,
        @NotBlank @Size(max = 255) String username) {
}
