package com.kronos.chiron.stats.dto;

import com.kronos.chiron.exercice.model.MuscleGroup;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

public record BilanHebdoDto(LocalDate lundi, LocalDate dernierJour, Entrainement entrainement, Nutrition nutrition,
        Forme forme, Double poidsKg) {

    public boolean estVide() {
        return entrainement.seances() == 0 && nutrition.joursNotes() == 0 && poidsKg == null && forme.estVide();
    }

    public record Entrainement(int seances, int series, long minutes, double tonnage, double kilometres,
            Map<MuscleGroup, Double> seriesParMuscle, List<Record> records) {
    }

    public record Record(String exercice, int reps, double poids) {
    }

    public record Nutrition(int joursNotes, Double kcal, Double proteines, Double cibleKcal, Double cibleProteines) {
    }

    public record Forme(Double sommeilHeures, Double fcRepos, Double vfcMs, Double pas, Double chargeCardio,
            Double energie, Double fatigue, Double courbatures) {

        boolean estVide() {
            return equals(new Forme(null, null, null, null, null, null, null, null));
        }
    }
}
