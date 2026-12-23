package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.ButNutrition;
import com.kronos.chiron.nutrition.model.NiveauActivite;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.utilisateur.model.ObjectifPrincipal;
import com.kronos.chiron.utilisateur.model.Sexe;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;

// WHY: Mifflin-St Jeor (1990), l'équation retenue par l'Academy of Nutrition and Dietetics pour les
// adultes, multipliée par le facteur d'activité usuel. Les protéines partent du poids de corps.
public final class CalculObjectif {

    public static final double FIBRES_PAR_JOUR_G = 30;

    private static final double PART_DES_LIPIDES = 0.25;
    private static final double KCAL_PAR_G_DE_LIPIDES = 9;
    private static final double KCAL_PAR_G = 4;

    private CalculObjectif() {
    }

    public static List<String> manquants(Utilisateur u) {
        List<String> manquants = new ArrayList<>();
        if (u.getPoidsCorps() == null) manquants.add("poids");
        if (u.getTailleCm() == null) manquants.add("taille");
        if (u.getDateNaissance() == null) manquants.add("naissance");
        if (u.getSexe() == null) manquants.add("sexe");
        return manquants;
    }

    public static MacrosDto calculer(Utilisateur u, NiveauActivite activite, ButNutrition but, LocalDate jour) {
        if (!manquants(u).isEmpty()) return null;
        double poids = u.getPoidsCorps();
        int age = Period.between(u.getDateNaissance(), jour).getYears();
        double repos = 10 * poids + 6.25 * u.getTailleCm() - 5 * age + constante(u.getSexe());
        double kcal = repos * activite.getFacteur() * ajustement(but);
        double proteines = poids * proteinesParKilo(but);
        double lipides = kcal * PART_DES_LIPIDES / KCAL_PAR_G_DE_LIPIDES;
        double glucides = Math.max(0, (kcal * (1 - PART_DES_LIPIDES) - proteines * KCAL_PAR_G) / KCAL_PAR_G);
        return new MacrosDto(Math.round(kcal), Math.round(proteines), Math.round(glucides), Math.round(lipides),
                FIBRES_PAR_JOUR_G);
    }

    public static ButNutrition butPour(ObjectifPrincipal objectif) {
        if (objectif == ObjectifPrincipal.PERTE_DE_GRAS) return ButNutrition.PERTE;
        return objectif == ObjectifPrincipal.HYPERTROPHIE ? ButNutrition.PRISE : ButNutrition.MAINTIEN;
    }

    public static NiveauActivite activitePour(Integer seancesParSemaine) {
        if (seancesParSemaine == null || seancesParSemaine <= 3) return NiveauActivite.LEGER;
        return seancesParSemaine <= 5 ? NiveauActivite.MODERE : NiveauActivite.INTENSE;
    }

    private static double constante(Sexe sexe) {
        return switch (sexe) {
            case HOMME -> 5;
            case FEMME -> -161;
            case AUTRE -> -78;
        };
    }

    private static double ajustement(ButNutrition but) {
        return switch (but) {
            case PERTE -> 0.85;
            case MAINTIEN -> 1;
            case PRISE -> 1.1;
        };
    }

    private static double proteinesParKilo(ButNutrition but) {
        return switch (but) {
            case PERTE -> 2;
            case MAINTIEN -> 1.6;
            case PRISE -> 1.8;
        };
    }
}
