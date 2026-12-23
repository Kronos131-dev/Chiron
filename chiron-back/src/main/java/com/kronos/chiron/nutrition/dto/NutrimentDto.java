package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.Nutriment;

public record NutrimentDto(Nutriment nutriment, Nutriment.Famille famille, String unite, double apport,
        double reference, double couverture) {
}
