package com.kronos.chiron.seance.dto;

import com.kronos.chiron.seance.model.TypeActionSeance;

public record ActionSeanceDto(TypeActionSeance type, Integer cible, Integer avec, String lien, Long definitionId,
        String nom, Integer serie, Integer nombre, Double poids, Integer reps, boolean faite, boolean douteux) {
}
