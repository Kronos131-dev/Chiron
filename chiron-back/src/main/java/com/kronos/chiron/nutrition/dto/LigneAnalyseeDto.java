package com.kronos.chiron.nutrition.dto;

public record LigneAnalyseeDto(String nom, double quantiteG, boolean quantiteEstimee, boolean aScanner,
        AlimentDto aliment, MacrosDto estimation) {
}
