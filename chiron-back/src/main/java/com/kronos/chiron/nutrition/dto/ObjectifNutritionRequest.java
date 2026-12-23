package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import com.kronos.chiron.nutrition.model.ButNutrition;
import com.kronos.chiron.nutrition.model.NiveauActivite;

public record ObjectifNutritionRequest(@NotNull NiveauActivite activite, @NotNull ButNutrition but, boolean automatique,
        @Positive @Max(10000) Double kcal, @PositiveOrZero @Max(1000) Double proteines,
        @PositiveOrZero @Max(2000) Double glucides, @PositiveOrZero @Max(1000) Double lipides) {
}
