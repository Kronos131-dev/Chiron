package com.kronos.chiron.seance.dto;

import jakarta.validation.Valid;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.util.List;

public record ExerciceEnCoursDto(@NotNull @Size(max = 200) String nom, Long blockId, String blockType,
        @NotNull @Size(max = 100) @Valid List<SerieEnCoursDto> series, Long definitionId) {
}
