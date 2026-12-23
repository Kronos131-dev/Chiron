package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;

public record NouvelAlimentRequest(@NotBlank @Size(max = 300) String nom,
        @NotNull @PositiveOrZero @Max(900) Double kcal, @NotNull @PositiveOrZero @Max(100) Double proteines,
        @NotNull @PositiveOrZero @Max(100) Double glucides, @NotNull @PositiveOrZero @Max(100) Double lipides,
        @PositiveOrZero @Max(100) Double fibres,
        @Positive Double portionG, boolean estime) {
}
