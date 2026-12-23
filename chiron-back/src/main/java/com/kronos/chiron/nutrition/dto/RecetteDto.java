package com.kronos.chiron.nutrition.dto;

import java.util.List;
import com.kronos.chiron.nutrition.model.Recette;

public record RecetteDto(Long id, String nom, double portions, MacrosDto parPortion, List<IngredientDto> ingredients) {

    public static RecetteDto de(Recette recette) {
        List<IngredientDto> ingredients = recette.getIngredients().stream()
                .map(i -> new IngredientDto(AlimentDto.de(i.getAliment()), i.getQuantiteG(), i.getUnite(),
                        i.getQuantite(), MacrosDto.de(i.getAliment(), i.getQuantiteG()).arrondis()))
                .toList();
        return new RecetteDto(recette.getId(), recette.getNom(), recette.getPortions(),
                parPortion(recette).arrondis(), ingredients);
    }

    public static MacrosDto parPortion(Recette recette) {
        return recette.getIngredients().stream()
                .map(i -> MacrosDto.de(i.getAliment(), i.getQuantiteG()))
                .reduce(MacrosDto.AUCUN, MacrosDto::plus)
                .fois(1 / recette.getPortions());
    }
}
