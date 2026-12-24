package com.kronos.chiron.seance.service;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ProgressionExerciceTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "8 | 80 | 8 | 80 | +2,5 kg",
            "6 | 80 | 6 | 80 | 1 à 2 reps de plus",
            "3 | 80 | 3 | 80 | soigner l'exécution",
            "10 | 80 | 6 | 80 | homogènes",
            "8 | 80 | 8 | 70 | homogènes",
            "12 | 0 | 12 | 0 | lest",
            "7 | 0 | 6 | 0 | une répétition de plus"})
    void prochaineFois_followsWhatWasDone(int reps1, double poids1, int reps2, double poids2, String attendu) {
        assertThat(ProgressionExercice.prochaineFois(exercice(1, serie(reps1, poids1), serie(reps2, poids2))))
                .contains(attendu);
    }

    // WHY: sur une machine d'assistance, le poids noté est une aide. Progresser, c'est en enlever.
    @Test
    void prochaineFois_assistedExercise_removesHelp() {
        assertThat(ProgressionExercice.prochaineFois(exercice(0, serie(8, 30), serie(8, 30))))
                .isEqualTo("enlever 5 kg d'assistance");
    }

    @Test
    void prochaineFois_dumbbells_countsPerDumbbell() {
        Exercice developpe = exercice(2, serie(10, 30), serie(10, 30));
        developpe.setDefinition(ExerciceDefinition.builder().typeEquipement(TypeEquipement.HALTERES).build());

        assertThat(ProgressionExercice.prochaineFois(developpe)).isEqualTo("+2 kg par haltère");
    }

    @Test
    void record_bestEstimatedMax_winsOverTheHeaviestSet() {
        List<Exercice> passages = List.of(exercice(1, serie(1, 100)), exercice(1, serie(10, 90)));

        assertThat(ProgressionExercice.record(passages)).get()
                .satisfies(sommet -> assertThat(sommet.serie().getPoids()).isEqualTo(90));
    }

    @Test
    void tendance_fewerThanThreeSessions_saysNothing() {
        assertThat(ProgressionExercice.tendance(List.of(exercice(1, serie(8, 80)), exercice(1, serie(8, 80)))))
                .isEmpty();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {"90, 90, 80, 80 | progression continue", "80, 80, 80, 80 | plateau",
            "70, 70, 80, 80 | régression marquée"})
    void tendance_mostRecentFirst_isReadInTheRightDirection(String charges, String attendu) {
        List<Exercice> passages = Arrays.stream(charges.split(", "))
                .map(poids -> exercice(1, serie(8, Double.parseDouble(poids)))).toList();

        assertThat(ProgressionExercice.tendance(passages).orElseThrow().diagnostic()).startsWith(attendu);
    }

    private static Exercice exercice(int charges, Serie... series) {
        return Exercice.builder().nom("Test").charges(charges).series(new ArrayList<>(List.of(series))).build();
    }

    private static Serie serie(int reps, double poids) {
        return Serie.builder().nombreReps(reps).poids(poids).build();
    }
}
