package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.Aliment;

public record MacrosDto(double kcal, double proteines, double glucides, double lipides) {

    public static final MacrosDto AUCUN = new MacrosDto(0, 0, 0, 0);

    public static MacrosDto de(Aliment aliment, double grammes) {
        double part = grammes / 100;
        return new MacrosDto(aliment.getKcal() * part, aliment.getProteines() * part, aliment.getGlucides() * part,
                aliment.getLipides() * part);
    }

    public MacrosDto plus(MacrosDto autre) {
        return new MacrosDto(kcal + autre.kcal, proteines + autre.proteines, glucides + autre.glucides,
                lipides + autre.lipides);
    }

    public MacrosDto fois(double facteur) {
        return new MacrosDto(kcal * facteur, proteines * facteur, glucides * facteur, lipides * facteur);
    }

    public MacrosDto arrondis() {
        return new MacrosDto(Math.round(kcal), auDixieme(proteines), auDixieme(glucides), auDixieme(lipides));
    }

    private static double auDixieme(double valeur) {
        return Math.round(valeur * 10) / 10.0;
    }
}
