package com.kronos.chiron.coach.dto;

import com.kronos.chiron.coach.model.ActionCoach;

import java.util.List;

public record ActionDto(Long id, String outil, String titre, List<String> lignes, boolean annulable, boolean annulee) {

    public static ActionDto de(ActionCoach action) {
        return new ActionDto(action.getId(), action.getOutil(), action.getTitre(),
                action.getLignes().isEmpty() ? List.of() : action.getLignes().lines().toList(),
                action.getRetour() != null && action.getAnnuleeLe() == null, action.getAnnuleeLe() != null);
    }
}
