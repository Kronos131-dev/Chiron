package com.kronos.chiron.video.dto;

import jakarta.validation.constraints.Min;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;

public record EchecEnvoiVideoDto(@Min(0) long debut, int statut,
        @NotNull @Pattern(regexp = "[A-Za-z]{1,40}") String erreur,
        @NotNull @Pattern(regexp = "[A-Za-z]{1,40}") String lecture, @Min(1) int essai) {
}
