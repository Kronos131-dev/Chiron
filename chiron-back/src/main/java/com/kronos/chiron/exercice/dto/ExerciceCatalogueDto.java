package com.kronos.chiron.exercice.dto;

import com.kronos.chiron.exercice.model.Famille;
import com.kronos.chiron.exercice.model.MouvementType;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.WodType;

import java.util.List;

public record ExerciceCatalogueDto(
        Long id,
        String nomFr,
        String nomEn,
        List<String> alias,
        MuscleGroup musclePrincipal,
        List<MuscleGroup> musclesSecondaires,
        TypeEquipement typeEquipement,
        MouvementType mouvement,
        NiveauDifficulte difficulte,
        boolean unilateral,
        int charges,
        boolean photo,
        CardioType cardioType,
        WodType wodType,
        Famille famille,
        Long varianteDe,
        String optionFr,
        String optionEn) {
}
