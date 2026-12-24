package com.kronos.chiron.seance.service;

import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;

import java.util.List;
import java.util.Optional;
import java.util.function.ToDoubleFunction;

public final class ProgressionExercice {

    private static final int PASSAGES_COMPARES = 6;
    private static final int PASSAGES_MIN = 3;
    private static final int REPS_POUR_MONTER = 8;
    private static final int REPS_POUR_AJOUTER = 5;
    private static final int REPS_POUR_LESTER = 12;

    private ProgressionExercice() {
    }

    public static Optional<Sommet> record(List<Exercice> passages) {
        Sommet meilleur = null;
        double meilleurEffort = 0;
        for (Exercice exercice : passages) {
            if (exercice.getCharges() == 0) continue;
            for (Serie serie : exercice.getSeries()) {
                double unRepMax = Soulevement.unRepMax(serie.getPoids(), serie.getNombreReps());
                double effort = unRepMax * Soulevement.facteur(exercice);
                if (effort <= meilleurEffort) continue;
                meilleurEffort = effort;
                meilleur = new Sommet(exercice, serie, unRepMax);
            }
        }
        return Optional.ofNullable(meilleur);
    }

    public static int repsMax(List<Exercice> passages) {
        return passages.stream().mapToInt(e -> (int) repsMax(e)).max().orElse(0);
    }

    // WHY: les passages arrivent du plus récent au plus ancien.
    public static Optional<Tendance> tendance(List<Exercice> passages) {
        List<Exercice> fenetre = passages.stream().filter(e -> !e.getSeries().isEmpty()).limit(PASSAGES_COMPARES)
                .toList();
        if (fenetre.size() < PASSAGES_MIN) return Optional.empty();
        int reference = Soulevement.facteur(fenetre.getFirst());
        boolean enCharge = fenetre.stream().anyMatch(e -> Soulevement.meilleur1Rm(e, reference) > 0);
        ToDoubleFunction<Exercice> mesure = enCharge
                ? e -> Soulevement.meilleur1Rm(e, reference)
                : ProgressionExercice::repsMax;
        int moitie = fenetre.size() / 2;
        double recente = moyenne(fenetre.subList(0, moitie), mesure);
        double ancienne = moyenne(fenetre.subList(fenetre.size() - moitie, fenetre.size()), mesure);
        double variation = ancienne > 0 ? (recente - ancienne) / ancienne * 100 : 0;
        return Optional.of(new Tendance(fenetre.size(), ancienne, recente, variation, enCharge));
    }

    public static String prochaineFois(Exercice dernier) {
        List<Serie> series = dernier.getSeries();
        double chargeMax = series.stream().mapToDouble(Serie::getPoids).max().orElse(0);
        double chargeMin = series.stream().mapToDouble(Serie::getPoids).min().orElse(0);
        int repsMax = series.stream().mapToInt(Serie::getNombreReps).max().orElse(0);
        int repsMin = series.stream().mapToInt(Serie::getNombreReps).min().orElse(0);
        if (chargeMax == 0) {
            return repsMin >= REPS_POUR_LESTER
                    ? "ajouter un lest léger ou passer à une variante plus difficile"
                    : "viser une répétition de plus par série";
        }
        if (dernier.getCharges() == 0) {
            return repsMin >= REPS_POUR_MONTER
                    ? "enlever 5 kg d'assistance"
                    : "garder la même assistance et viser " + REPS_POUR_MONTER + " reps";
        }
        boolean homogenes = chargeMax == chargeMin && repsMax - repsMin <= 1;
        if (!homogenes) return "garder la charge et rendre les séries homogènes avant d'ajouter du poids";
        if (repsMin >= REPS_POUR_MONTER) return palier(dernier);
        if (repsMin >= REPS_POUR_AJOUTER) return "viser 1 à 2 reps de plus par série avant de monter la charge";
        return "garder la charge et soigner l'exécution";
    }

    private static String palier(Exercice exercice) {
        TypeEquipement materiel = exercice.getDefinition() == null
                ? null
                : exercice.getDefinition().getTypeEquipement();
        if (exercice.getCharges() == 2 && materiel == TypeEquipement.HALTERES) return "+2 kg par haltère";
        if (materiel == TypeEquipement.KETTLEBELL) return "prendre la kettlebell au-dessus (+4 kg)";
        return "+2,5 kg sur la charge de travail";
    }

    private static double repsMax(Exercice exercice) {
        return exercice.getSeries().stream().mapToInt(Serie::getNombreReps).max().orElse(0);
    }

    private static double moyenne(List<Exercice> passages, ToDoubleFunction<Exercice> mesure) {
        return passages.stream().mapToDouble(mesure).filter(valeur -> valeur > 0).average().orElse(0);
    }

    public record Sommet(Exercice exercice, Serie serie, double unRepMax) {
    }

    public record Tendance(int passages, double ancienne, double recente, double variationPct, boolean enCharge) {

        public String diagnostic() {
            if (variationPct > 5) return "progression continue";
            if (variationPct > 2) return "progression légère";
            if (variationPct >= -2) return "plateau : changer de schéma, de variante, ou alléger une semaine";
            if (variationPct >= -8)
                return "légère régression : vérifier sommeil et alimentation, une semaine à -20 % peut débloquer";
            return "régression marquée : une semaine de décharge (volume -50 %, charges -20 %)";
        }
    }
}
