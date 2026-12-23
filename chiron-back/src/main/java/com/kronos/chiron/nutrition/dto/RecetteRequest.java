package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import jakarta.validation.Valid;
import java.util.List;

public record RecetteRequest(@NotBlank @Size(max = 160) String nom, @NotNull @Positive @Max(100) Double portions,
        @NotEmpty @Valid List<LigneRequest> ingredients) {
}
