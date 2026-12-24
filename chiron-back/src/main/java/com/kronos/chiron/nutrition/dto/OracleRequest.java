package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.MomentRepas;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

import java.time.LocalDate;
import java.util.List;

public record OracleRequest(@NotBlank @Size(max = 60) String cle, @NotNull LocalDate jour,
        @NotNull MomentRepas moment, @Size(max = 1000) String texte,
        @Size(max = 3) List<@NotNull @Size(max = 6_000_000) @Pattern(regexp = AnalyseRepasRequest.PHOTO) String> photos,
        @Size(max = 40) List<@NotNull Long> remplace, @Size(max = 5) String langue) {
}
