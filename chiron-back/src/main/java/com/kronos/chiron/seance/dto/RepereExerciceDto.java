package com.kronos.chiron.seance.dto;

import java.util.List;

public record RepereExerciceDto(String id, List<String> series) {

    public static RepereExerciceDto de(ExerciceTelephoneDto exercice) {
        return new RepereExerciceDto(exercice.id(), exercice.series().stream().map(SerieTelephoneDto::id).toList());
    }
}
