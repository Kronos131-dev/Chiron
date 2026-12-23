package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;
import com.kronos.chiron.nutrition.model.MomentRepas;

public record CopieRequest(@NotBlank @Size(max = 60) String cle, @NotNull LocalDate de, @NotNull LocalDate vers,
        MomentRepas moment) {
}
