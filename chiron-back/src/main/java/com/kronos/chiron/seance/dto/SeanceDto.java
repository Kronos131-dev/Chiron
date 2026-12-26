package com.kronos.chiron.seance.dto;

import com.fasterxml.jackson.annotation.JsonFormat;
import com.fasterxml.jackson.annotation.JsonProperty;
import com.fasterxml.jackson.annotation.OptBoolean;
import com.kronos.chiron.utilisateur.dto.ProfileDto;

import java.time.LocalDateTime;
import java.util.List;

public record SeanceDto(
        Long id,
        String titre,
        String note,
        @JsonFormat(lenient = OptBoolean.FALSE) LocalDateTime startTime,
        @JsonFormat(lenient = OptBoolean.FALSE) LocalDateTime endTime,
        Integer weekNumber,
        Boolean historique,
        ProfileDto utilisateur,
        List<ExerciceDto> exercices,
        Long modeleId,
        @JsonProperty(access = JsonProperty.Access.WRITE_ONLY) String cleEnvoi,
        @JsonProperty(access = JsonProperty.Access.READ_ONLY) DureeSeanceDto duree,
        Long salleId,
        @JsonProperty(access = JsonProperty.Access.READ_ONLY) Boolean preparee) {

    public SeanceDto(Long id, String titre, String note, LocalDateTime startTime, LocalDateTime endTime,
            Integer weekNumber, Boolean historique, ProfileDto utilisateur, List<ExerciceDto> exercices) {
        this(id, titre, note, startTime, endTime, weekNumber, historique, utilisateur, exercices, null, null, null,
                null, null);
    }

    public SeanceDto(Long id, String titre, String note, LocalDateTime startTime, LocalDateTime endTime,
            Integer weekNumber, Boolean historique, ProfileDto utilisateur, List<ExerciceDto> exercices,
            Long modeleId) {
        this(id, titre, note, startTime, endTime, weekNumber, historique, utilisateur, exercices, modeleId, null, null,
                null, null);
    }

    public SeanceDto avecDuree(DureeSeanceDto duree) {
        return new SeanceDto(id, titre, note, startTime, endTime, weekNumber, historique, utilisateur, exercices,
                modeleId, cleEnvoi, duree, salleId, preparee);
    }
}
