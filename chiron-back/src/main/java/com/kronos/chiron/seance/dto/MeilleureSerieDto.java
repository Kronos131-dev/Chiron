package com.kronos.chiron.seance.dto;

import java.time.LocalDateTime;

public record MeilleureSerieDto(double poids, int reps, int charges, boolean unilateral, LocalDateTime quand,
        Long salleId) {
}
