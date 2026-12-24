package com.kronos.chiron.journalier.dto;

import com.kronos.chiron.journalier.model.EtatJournalier;

import java.time.LocalDate;

public record EtatDuJourDto(LocalDate date, Double sommeilHeures, Integer fatigue, Integer courbatures, Integer stress,
        Integer energie, String notes) {

    public static EtatDuJourDto de(EtatJournalier e) {
        return new EtatDuJourDto(e.getDate(), e.getSommeilHeures(), e.getFatigue(), e.getCourbatures(), e.getStress(),
                e.getEnergie(), e.getNotes());
    }

    public static EtatDuJourDto vide(LocalDate date) {
        return new EtatDuJourDto(date, null, null, null, null, null, null);
    }

    public boolean estVide() {
        return equals(vide(date));
    }
}
