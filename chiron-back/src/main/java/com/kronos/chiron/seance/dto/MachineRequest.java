package com.kronos.chiron.seance.dto;

import com.kronos.chiron.nutrition.dto.AnalyseRepasRequest;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Pattern;
import jakarta.validation.constraints.Size;

public record MachineRequest(
        @NotNull @Size(max = 6_000_000) @Pattern(regexp = AnalyseRepasRequest.PHOTO) String photo, Long salleId) {
}
