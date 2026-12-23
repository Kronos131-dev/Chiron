package com.kronos.chiron.programme.dto;

import com.kronos.chiron.exercice.dto.MuscleSolliciteDto;

import java.time.LocalDateTime;
import java.util.List;

public record PropositionSeanceDto(
        Long id,
        String titre,
        int nbSeries,
        List<ApercuExerciceDto> exercices,
        List<MuscleSolliciteDto> muscles,
        LocalDateTime derniereFois,
        boolean suggeree) {
}
