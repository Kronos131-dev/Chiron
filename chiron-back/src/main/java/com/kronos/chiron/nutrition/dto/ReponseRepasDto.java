package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.EffetReponse;

public record ReponseRepasDto(String libelle, EffetReponse effet, Integer ligne, AlimentDto aliment,
        Double quantiteG, Double cuitG) {

    public static ReponseRepasDto sansEffet(String libelle) {
        return new ReponseRepasDto(libelle, EffetReponse.AUCUN, null, null, null, null);
    }

    public static ReponseRepasDto peser(String libelle, int ligne, double grammes, Double cuitG) {
        return new ReponseRepasDto(libelle, EffetReponse.PESER, ligne, null, grammes, cuitG);
    }

    public static ReponseRepasDto ajouter(String libelle, AlimentDto aliment, double grammes) {
        return new ReponseRepasDto(libelle, EffetReponse.AJOUTER, null, aliment, grammes, null);
    }

    public static ReponseRepasDto aDire(String libelle) {
        return new ReponseRepasDto(libelle, EffetReponse.DIRE, null, null, null, null);
    }
}
