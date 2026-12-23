package com.kronos.chiron.nutrition.dto;

import java.time.LocalDate;
import java.util.List;

public record JourneeDto(LocalDate jour, MacrosDto objectif, MacrosDto total, List<ConsommationDto> consommations,
        List<RepasPrevuDto> prevus) {
}
