package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import jakarta.validation.Valid;
import com.kronos.chiron.nutrition.model.MomentRepas;

public record ModificationConsommationRequest(@NotNull MomentRepas moment, @NotNull @Valid LigneRequest ligne) {
}
