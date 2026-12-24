package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.UniteMenagere;
import lombok.Builder;

@Builder(toBuilder = true)
public record LigneAnalyseeDto(String nom, double quantiteG, UniteMenagere unite, Double quantite,
        boolean quantiteEstimee, FourchetteDto fourchette, Double cuitG, boolean aScanner, boolean valeursLues,
        AlimentDto aliment, MacrosDto estimation) {
}
