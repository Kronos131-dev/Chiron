package com.kronos.chiron.stats.dto;

import java.time.LocalDateTime;

public record MuscleRecuperationDto(
        String muscle,
        double chaleur,
        double series,
        LocalDateTime derniereFois,
        int pretDansHeures) {
}
