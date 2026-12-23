package com.kronos.chiron.nutrition.dto;

import jakarta.validation.constraints.*;
import com.kronos.chiron.nutrition.model.UniteMenagere;

public record LigneRequest(@NotNull Long alimentId, @NotNull @Positive @Max(10000) Double quantiteG,
        UniteMenagere unite, @Positive Double quantite) {

    public UniteMenagere uniteOuGrammes() {
        return unite == null || quantite == null ? UniteMenagere.G : unite;
    }

    public double quantiteSaisie() {
        return unite == null || quantite == null ? quantiteG : quantite;
    }
}
