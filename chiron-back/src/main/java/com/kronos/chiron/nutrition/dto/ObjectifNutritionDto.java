package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.ButNutrition;
import com.kronos.chiron.nutrition.model.NiveauActivite;
import java.util.List;

public record ObjectifNutritionDto(NiveauActivite activite, ButNutrition but, boolean automatique, MacrosDto cible,
        MacrosDto conseil, List<String> manquants) {
}
