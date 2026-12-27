package com.kronos.chiron.seance.dto;

import com.fasterxml.jackson.annotation.JsonProperty;

import java.util.List;
import java.util.UUID;

public record SerieDto(
        @JsonProperty(access = JsonProperty.Access.READ_ONLY) Long id,
        Double poids,
        Integer reps,
        String commentaire,
        List<DegressifDto> degressifs,
        Double dureeMin,
        Double distanceM,
        Double allureKmh,
        Double pentePct,
        Double calories,
        Long courseTraceId,
        UUID videoCle) {

    public SerieDto(Double poids, Integer reps, String commentaire, List<DegressifDto> degressifs, Double dureeMin,
            Double distanceM, Double allureKmh, Double pentePct, Double calories, Long courseTraceId) {
        this(null, poids, reps, commentaire, degressifs, dureeMin, distanceM, allureKmh, pentePct, calories,
                courseTraceId, null);
    }

    public SerieDto sansIdentite() {
        return new SerieDto(poids, reps, commentaire, degressifs, dureeMin, distanceM, allureKmh, pentePct, calories,
                courseTraceId);
    }
}
