package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import java.time.LocalDate;

public record PeseeDto(@NotNull LocalDate jour, @NotNull @DecimalMin("20") @DecimalMax("400") Double poidsKg) {
}
