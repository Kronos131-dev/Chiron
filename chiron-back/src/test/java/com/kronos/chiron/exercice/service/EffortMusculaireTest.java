package com.kronos.chiron.exercice.service;

import com.kronos.chiron.exercice.dto.MuscleSolliciteDto;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;
import org.junit.jupiter.api.Test;

import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;

class EffortMusculaireTest {

    @Test
    void musclesSollicites_countsSecondaryMusclesAsHalf_andSortsByEffort() {
        // Given
        Exercice couche = exercice(4, MuscleGroup.PECTORAUX, MuscleGroup.TRICEPS, MuscleGroup.EPAULES);
        Exercice extension = exercice(3, MuscleGroup.TRICEPS);

        // When
        List<MuscleSolliciteDto> muscles = EffortMusculaire.musclesSollicites(List.of(couche, extension));

        // Then
        assertThat(muscles).containsExactly(
                new MuscleSolliciteDto("TRICEPS", 5),
                new MuscleSolliciteDto("PECTORAUX", 4),
                new MuscleSolliciteDto("EPAULES", 2));
    }

    @Test
    void musclesSollicites_ignoresFreeTextExercisesAndEmptyOnes() {
        // Given
        Exercice libre = new Exercice();
        libre.addSerie(new Serie());
        Exercice sansSerie = exercice(0, MuscleGroup.DOS);

        // When
        List<MuscleSolliciteDto> muscles = EffortMusculaire.musclesSollicites(List.of(libre, sansSerie));

        // Then
        assertThat(muscles).isEmpty();
    }

    private static Exercice exercice(int nbSeries, MuscleGroup principal, MuscleGroup... secondaires) {
        Exercice exercice = new Exercice();
        exercice.setDefinition(ExerciceDefinition.builder()
                .musclePrincipal(principal)
                .musclesSecondaires(List.of(secondaires))
                .build());
        IntStream.range(0, nbSeries).forEach(i -> exercice.addSerie(new Serie()));
        return exercice;
    }
}
