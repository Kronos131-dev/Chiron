package com.kronos.chiron.utilisateur.dto;

import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record ReposPrefsDto(@Min(15) @Max(900) int defaut, @Min(15) @Max(900) Integer lourd,
        @Min(15) @Max(900) Integer fin) {
}
