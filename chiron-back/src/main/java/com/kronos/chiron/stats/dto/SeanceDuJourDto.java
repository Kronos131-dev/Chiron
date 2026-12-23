package com.kronos.chiron.stats.dto;

import com.kronos.chiron.exercice.dto.MuscleSolliciteDto;

import java.util.List;

public record SeanceDuJourDto(
        Long id,
        String titre,
        double tonnage,
        int nbSeries,
        Integer dureeMin,
        List<MuscleSolliciteDto> muscles) {
}
