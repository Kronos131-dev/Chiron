package com.kronos.chiron.stats.dto;

import com.kronos.chiron.nutrition.dto.MacrosDto;
import java.time.LocalDate;

public record NutritionPointDto(
        LocalDate date,
        Double kcal,
        Double proteines,
        Double glucides,
        Double lipides,
        Double fibres,
        Double targetKcal,
        MacrosDto objectif,
        Integer pas) {
}
