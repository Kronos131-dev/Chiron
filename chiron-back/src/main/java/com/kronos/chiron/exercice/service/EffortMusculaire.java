package com.kronos.chiron.exercice.service;

import com.kronos.chiron.exercice.dto.MuscleSolliciteDto;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.seance.model.Exercice;

import java.util.Collection;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;

public final class EffortMusculaire {

    private static final double PART_DES_MUSCLES_SECONDAIRES = 0.5;

    private EffortMusculaire() {
    }

    public static Map<MuscleGroup, Double> seriesParMuscle(Collection<Exercice> exercices) {
        Map<MuscleGroup, Double> series = new EnumMap<>(MuscleGroup.class);
        for (Exercice exercice : exercices) {
            ExerciceDefinition definition = exercice.getDefinition();
            if (definition == null || definition.getMusclePrincipal() == null) continue;
            double nbSeries = exercice.getSeries().size();
            series.merge(definition.getMusclePrincipal(), nbSeries, Double::sum);
            definition.getMusclesSecondaires()
                    .forEach(muscle -> series.merge(muscle, nbSeries * PART_DES_MUSCLES_SECONDAIRES, Double::sum));
        }
        return series;
    }

    public static List<MuscleSolliciteDto> musclesSollicites(Collection<Exercice> exercices) {
        return seriesParMuscle(exercices).entrySet().stream()
                .filter(effort -> effort.getValue() > 0)
                .map(effort -> new MuscleSolliciteDto(effort.getKey().name(), effort.getValue()))
                .sorted(Comparator.comparingDouble(MuscleSolliciteDto::series).reversed())
                .toList();
    }
}
