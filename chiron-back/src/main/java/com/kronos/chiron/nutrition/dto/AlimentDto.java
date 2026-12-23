package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.SourceAliment;

public record AlimentDto(Long id, String nom, SourceAliment source, String groupe, boolean personnel, Double portionG,
        double kcal, double proteines, double glucides, double lipides, Double fibres, Double sucres, Double satures,
        Double sel) {

    public static AlimentDto de(Aliment a) {
        return new AlimentDto(a.getId(), a.getNom(), a.getSource(), a.getGroupe(), a.getProprietaire() != null,
                a.getPortionG(), a.getKcal(), a.getProteines(), a.getGlucides(), a.getLipides(), a.getFibres(),
                a.getSucres(), a.getSatures(), a.getSel());
    }
}
