package com.kronos.chiron.utilisateur.dto;

import com.kronos.chiron.utilisateur.model.Statue;
import jakarta.validation.constraints.NotNull;

public record StatueDto(@NotNull Statue statue) {
}
