package com.kronos.chiron.performance.service;

import com.kronos.chiron.utilisateur.model.Sexe;

// WHY: formule DOTS (Tim Konertz, 2019), polynôme de degré 4 borné sur la plage officielle
// [40, 210] kg homme et [40, 150] kg femme, pour normaliser la force entre gabarits sans
// pénaliser les athlètes lourds comme le ratio linéaire 1RM / poids de corps.
public final class ScoreDots {

    private static final double POIDS_MIN = 40.0;
    private static final double POIDS_MAX_HOMME = 210.0;
    private static final double POIDS_MAX_FEMME = 150.0;

    private static final double A_HOMME = -0.0000010930;
    private static final double B_HOMME = 0.0007391293;
    private static final double C_HOMME = -0.1918759221;
    private static final double D_HOMME = 24.0900756;
    private static final double E_HOMME = -307.75076;

    private static final double A_FEMME = -0.0000010706;
    private static final double B_FEMME = 0.0005158568;
    private static final double C_FEMME = -0.1126655495;
    private static final double D_FEMME = 13.6175032;
    private static final double E_FEMME = -57.96288;

    private ScoreDots() {
    }

    public static double coefficient(double poidsCorps, Sexe sexe) {
        if (poidsCorps <= 0) return 0;
        if (sexe == Sexe.FEMME) return coefficientFemme(poidsCorps);
        if (sexe == Sexe.AUTRE) return 0.5 * (coefficientHomme(poidsCorps) + coefficientFemme(poidsCorps));
        return coefficientHomme(poidsCorps);
    }

    public static double score(double rm1, double poidsCorps, Sexe sexe) {
        if (rm1 <= 0 || poidsCorps <= 0) return 0;
        return rm1 * coefficient(poidsCorps, sexe);
    }

    public static double rm1PourScore(double scoreCible, double poidsCorps, Sexe sexe) {
        double coeff = coefficient(poidsCorps, sexe);
        if (scoreCible <= 0 || coeff <= 0) return 0;
        return scoreCible / coeff;
    }

    private static double coefficientHomme(double poidsCorps) {
        double m = Math.clamp(poidsCorps, POIDS_MIN, POIDS_MAX_HOMME);
        return 500.0 / ((((A_HOMME * m + B_HOMME) * m + C_HOMME) * m + D_HOMME) * m + E_HOMME);
    }

    private static double coefficientFemme(double poidsCorps) {
        double m = Math.clamp(poidsCorps, POIDS_MIN, POIDS_MAX_FEMME);
        return 500.0 / ((((A_FEMME * m + B_FEMME) * m + C_FEMME) * m + D_FEMME) * m + E_FEMME);
    }
}
