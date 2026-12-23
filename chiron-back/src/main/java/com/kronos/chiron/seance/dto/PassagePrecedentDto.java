package com.kronos.chiron.seance.dto;

import java.time.LocalDateTime;

public record PassagePrecedentDto(LocalDateTime quand, ExerciceDto exercice, double chargeMax, double meilleur1Rm,
        int repsSansCharge) {
}
