package com.kronos.chiron.salle.dto;

import java.time.LocalDateTime;
import java.util.List;

public record SalleDto(Long id, String nom, List<SalleExerciceDto> exercices, int seances,
        LocalDateTime derniereFois) {
}
