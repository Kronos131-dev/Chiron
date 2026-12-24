package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import jakarta.validation.Valid;
import java.time.LocalDate;
import java.util.List;
import com.kronos.chiron.nutrition.model.MomentRepas;

public record AjoutRepasRequest(@NotBlank @Size(max = 60) String cle, @NotNull LocalDate jour,
        @NotNull MomentRepas moment, @Valid List<LigneRequest> lignes, Long recetteId,
        @Positive @Max(50) Double portions, Long repasPrevuId, Long avec) {

    public AjoutRepasRequest(String cle, LocalDate jour, MomentRepas moment, List<LigneRequest> lignes, Long recetteId,
            Double portions, Long repasPrevuId) {
        this(cle, jour, moment, lignes, recetteId, portions, repasPrevuId, null);
    }
}
