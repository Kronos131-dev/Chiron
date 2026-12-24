package com.kronos.chiron.nutrition.dto;

public record LigneNoteeDto(ConsommationDto consommation, boolean quantiteEstimee, FourchetteDto fourchette,
        Double cuitG, boolean aScanner) {

    public static LigneNoteeDto sure(ConsommationDto consommation) {
        return new LigneNoteeDto(consommation, false, null, null, false);
    }

    public static LigneNoteeDto de(ConsommationDto consommation, LigneAnalyseeDto lue) {
        return new LigneNoteeDto(consommation, lue.quantiteEstimee(), lue.fourchette(), lue.cuitG(), lue.aScanner());
    }
}
