package com.kronos.chiron.seance.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.util.List;

public record ExerciceTelephoneDto(@NotBlank @Size(max = 60) String id, @NotNull @Size(max = 200) String nom,
        Long definitionId, Long blockId, @Size(max = 20) String blockType, boolean unilateral, Integer charges,
        boolean sansCharge, @NotNull @Size(max = 100) @Valid List<SerieTelephoneDto> series) {
}
