package com.kronos.chiron.programme.dto;

public record ApercuExerciceDto(
        String nom,
        int nbSeries,
        int repsMin,
        int repsMax,
        double poidsMax,
        double dureeMin) {
}
