package com.kronos.chiron.seance.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.seance.model.Degressif;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class SoulevementTest {

    private static Exercice exercice(int charges, boolean unilateral, Serie... series) {
        return Exercice.builder().charges(charges).unilateral(unilateral).series(List.of(series)).build();
    }

    private static Serie serie(double poids, int reps) {
        return Serie.builder().poids(poids).nombreReps(reps).build();
    }

    private static ExerciceDefinition definition(TypeEquipement materiel, MuscleGroup muscle, int charges,
            boolean unilateral) {
        return ExerciceDefinition.builder().typeEquipement(materiel).musclePrincipal(muscle).charges(charges)
                .unilateral(unilateral).build();
    }

    @ParameterizedTest(name = "{0}")
    @CsvSource({
            "barre au total,             1, false, 100, 500",
            "deux haltères,              2, false,  30, 300",
            "une haltère par bras,       1, true,   30, 300",
            "fentes avec deux haltères,  2, true,   20, 400",
            "machine assistée,           0, false,  25,   0"})
    void tonnage_selonLaFaconDeNoter(String cas, int charges, boolean unilateral, double poids, double attendu) {
        assertThat(Soulevement.tonnage(exercice(charges, unilateral, serie(poids, 5)))).isEqualTo(attendu);
    }

    @Test
    void tonnage_serieDegressive_ajouteChaquePalier() {
        Serie serie = serie(30, 10);
        serie.addDegressif(Degressif.builder().poids(20).nombreReps(5).build());

        assertThat(Soulevement.tonnage(exercice(2, false, serie))).isEqualTo(800);
    }

    @ParameterizedTest
    @CsvSource({
            "100, 1, 100.0",
            "100, 5, 112.5",
            "100, 8, 118.14",
            "100, 10, 120.82",
            "100, 12, 123.01",
            "50, 30, 61.50",
            "0, 10, 0",
            "80, 0, 0"})
    void unRepMax_resteCredibleSurLesSeriesLongues(double poids, int reps, double attendu) {
        assertThat(Soulevement.unRepMax(poids, reps)).isCloseTo(attendu, within(0.02));
    }

    @Test
    void meilleur1Rm_machineAssistee_nEnTirePas() {
        assertThat(Soulevement.meilleur1Rm(exercice(0, false, serie(40, 8)), 1)).isZero();
    }

    @Test
    void chargesParDefaut_unBrasALaFois_neGardeQuUneHaltere() {
        ExerciceDefinition curl = definition(TypeEquipement.HALTERES, MuscleGroup.BICEPS, 2, false);

        assertThat(Soulevement.chargesParDefaut(curl, false)).isEqualTo(2);
        assertThat(Soulevement.chargesParDefaut(curl, true)).isEqualTo(1);
    }

    @Test
    void chargesParDefaut_uneJambeALaFois_gardeLesDeuxHalteres() {
        ExerciceDefinition squat = definition(TypeEquipement.HALTERES, MuscleGroup.QUADRICEPS, 2, false);

        assertThat(Soulevement.chargesParDefaut(squat, true)).isEqualTo(2);
    }

    @Test
    void chargesParDefaut_exerciceLibre_compteLePoidsUneFois() {
        assertThat(Soulevement.chargesParDefaut(null, false)).isEqualTo(1);
    }

    @Test
    void convention_ditCeQueLePoidsDesigne() {
        assertThat(Soulevement.convention(2, false, TypeEquipement.HALTERES)).isEqualTo("poids par haltère");
        assertThat(Soulevement.convention(1, true, TypeEquipement.POULIE)).isEqualTo("reps de chaque côté");
        assertThat(Soulevement.convention(2, true, TypeEquipement.KETTLEBELL))
                .isEqualTo("poids par kettlebell, reps de chaque côté");
        assertThat(Soulevement.convention(0, false, TypeEquipement.MACHINE)).isEqualTo("poids d'assistance");
        assertThat(Soulevement.convention(1, false, TypeEquipement.BARRE)).isEmpty();
    }
}
