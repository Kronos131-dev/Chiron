package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.Aliment;

public record MacrosDto(double kcal, double proteines, double glucides, double lipides, Double fibres) {

    public static final MacrosDto AUCUN = new MacrosDto(0, 0, 0, 0);
    private static final double NUTRIMENTS_MAX_POUR_100G = 105;

    public MacrosDto(double kcal, double proteines, double glucides, double lipides) {
        this(kcal, proteines, glucides, lipides, null);
    }

    public static MacrosDto de(Aliment aliment, double grammes) {
        return new MacrosDto(aliment.getKcal(), aliment.getProteines(), aliment.getGlucides(), aliment.getLipides(),
                aliment.getFibres()).fois(grammes / 100);
    }

    // WHY: 100 g d'aliment ne peuvent pas contenir plus de 100 g de nutriments. Un modèle qui dépasse a donné
    // les valeurs de l'assiette entière ; la marge couvre les arrondis des étiquettes.
    public static boolean tiennentDans100g(double proteines, double glucides, double lipides) {
        return proteines + glucides + lipides <= NUTRIMENTS_MAX_POUR_100G;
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
