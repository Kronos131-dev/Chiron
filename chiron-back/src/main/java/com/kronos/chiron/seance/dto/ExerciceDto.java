package com.kronos.chiron.seance.dto;

import java.util.List;

public record ExerciceDto(
        Long id,
        String nom,
        String commentaire,
        Long exerciceDefinitionId,
        List<SerieDto> series,
        Long blockId,
        String blockType,
        String cardioType,
        String wodType,
        boolean unilateral,
        Integer reposSecondes,
        Integer charges) {

    public ExerciceDto(Long id, String nom, String commentaire, Long exerciceDefinitionId, List<SerieDto> series,
            Long blockId, String blockType, String cardioType, String wodType, boolean unilateral,
            Integer reposSecondes) {
        this(id, nom, commentaire, exerciceDefinitionId, series, blockId, blockType, cardioType, wodType, unilateral,
                reposSecondes, null);
    }
}
