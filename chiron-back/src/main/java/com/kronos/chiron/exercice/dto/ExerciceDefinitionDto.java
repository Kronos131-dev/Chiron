package com.kronos.chiron.exercice.dto;

import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.WodType;
import com.kronos.chiron.exercice.model.MouvementType;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;

import java.util.List;

public record ExerciceDefinitionDto(
        Long id,
        String nomFr,
        String nomEn,
        String imageUrl,
        String imageUrl2,
        MuscleGroup musclePrincipal,
        List<MuscleGroup> musclesSecondaires,
        TypeEquipement typeEquipement,
        NiveauDifficulte difficulte,
        String descriptionFr,
        String descriptionEn,
        CardioType cardioType,
        WodType wodType,
        MouvementType mouvement,
        boolean unilateral,
        int charges,
        String resumeFr,
        String resumeEn,
        String miseEnPlaceFr,
        String miseEnPlaceEn,
        String erreursFr,
        String erreursEn,
        List<String> alias) {
}
