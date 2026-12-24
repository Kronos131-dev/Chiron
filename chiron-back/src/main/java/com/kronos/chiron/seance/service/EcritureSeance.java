package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

public final class EcritureSeance {

    private EcritureSeance() {
    }

    public static String nom(Exercice exercice) {
        String convention = Soulevement.convention(exercice);
        return convention.isEmpty() ? exercice.getNom() : exercice.getNom() + " (" + convention + ")";
    }

    public static String series(Exercice exercice) {
        return exercice.getSeries().isEmpty() ? "aucune série" : String.join(", ", lignes(exercice.getSeries()));
    }

    public static List<String> lignes(List<Serie> series) {
        List<String> lignes = new ArrayList<>();
        String precedente = null;
        int fois = 0;
        for (Serie serie : series) {
            String ecrite = serie(serie);
            if (ecrite.equals(precedente)) {
                fois++;
                lignes.set(lignes.size() - 1, fois + " × " + ecrite);
            } else {
                lignes.add(ecrite);
                precedente = ecrite;
                fois = 1;
            }
        }
        return lignes;
    }

    public static String serie(Serie serie) {
        String effort = serie.getDureeMin() != null || serie.getDistanceM() != null
                ? cardio(serie)
                : charge(serie.getNombreReps(), serie.getPoids());
        String degressifs = serie.getDegressifs().stream()
                .map(d -> " puis " + charge(d.getNombreReps(), d.getPoids()))
                .reduce("", String::concat);
        String commentaire = serie.getCommentaire() == null || serie.getCommentaire().isBlank()
                ? ""
                : " (" + serie.getCommentaire().strip() + ")";
        return effort + degressifs + commentaire;
    }

    public static String charge(int reps, double poids) {
        return poids == 0 ? reps + " reps" : reps + " à " + nombre(poids) + " kg";
    }

    public static String nombre(double valeur) {
        String ecrit = String.format(Locale.FRANCE, "%.2f", valeur);
        return ecrit.replaceAll("0+$", "").replaceAll(",$", "");
    }

    private static String cardio(Serie serie) {
        List<String> mesures = new ArrayList<>();
        if (serie.getDureeMin() != null) mesures.add(nombre(serie.getDureeMin()) + " min");
        if (serie.getDistanceM() != null) mesures.add(nombre(serie.getDistanceM() / 1000) + " km");
        if (serie.getAllureKmh() != null) mesures.add(nombre(serie.getAllureKmh()) + " km/h");
        if (serie.getPentePct() != null) mesures.add("pente " + nombre(serie.getPentePct()) + " %");
        return String.join(", ", mesures);
    }
}
