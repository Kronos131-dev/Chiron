package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.Aliment;

public record MacrosDto(double kcal, double proteines, double glucides, double lipides, Double fibres) {

    public static final MacrosDto AUCUN = new MacrosDto(0, 0, 0, 0);

    public MacrosDto(double kcal, double proteines, double glucides, double lipides) {
        this(kcal, proteines, glucides, lipides, null);
    }

    public static MacrosDto de(Aliment aliment, double grammes) {
        return new MacrosDto(aliment.getKcal(), aliment.getProteines(), aliment.getGlucides(), aliment.getLipides(),
                aliment.getFibres()).fois(grammes / 100);
    }

    public MacrosDto avecFibres(Double grammes) {
        return new MacrosDto(kcal, proteines, glucides, lipides, grammes);
    }

    public MacrosDto plus(MacrosDto autre) {
        return new MacrosDto(kcal + autre.kcal, proteines + autre.proteines, glucides + autre.glucides,
                lipides + autre.lipides, sommeConnue(fibres, autre.fibres));
    }

    public MacrosDto fois(double facteur) {
        return new MacrosDto(kcal * facteur, proteines * facteur, glucides * facteur, lipides * facteur,
                fibres == null ? null : fibres * facteur);
    }

    public MacrosDto arrondis() {
        return new MacrosDto(Math.round(kcal), auDixieme(proteines), auDixieme(glucides), auDixieme(lipides),
                fibres == null ? null : auDixieme(fibres));
    }

    private static Double sommeConnue(Double a, Double b) {
        if (a == null) return b;
        return b == null ? a : Double.valueOf(a + b);
    }

    private static double auDixieme(double valeur) {
        return Math.round(valeur * 10) / 10.0;
    }
}
