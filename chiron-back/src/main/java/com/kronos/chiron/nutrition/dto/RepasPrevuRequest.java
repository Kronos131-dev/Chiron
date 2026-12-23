package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import java.time.DayOfWeek;

public record RepasPrevuRequest(@NotNull DayOfWeek jourSemaine, @NotNull MomentRepas moment, Long recetteId,
        Long alimentId, @Positive @Max(10000) Double quantiteG, UniteMenagere unite,
        @NotNull @Positive Double quantite) {
}
