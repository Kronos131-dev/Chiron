package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.UniteMenagere;

public record IngredientDto(AlimentDto aliment, double quantiteG, UniteMenagere unite, double quantite,
        MacrosDto macros) {
}
