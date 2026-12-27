package com.kronos.chiron.video.dto;

import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Positive;
import jakarta.validation.constraints.Size;

import java.util.UUID;

public record OuvertureVideoDto(@NotNull UUID cle, @Positive long taille, @Size(max = 255) String exercice,
        Long definitionId, Double poids, Integer reps) {
}
