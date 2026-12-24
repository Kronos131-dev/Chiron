package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.MomentRepas;

import java.time.LocalDate;
import java.util.List;

public record RepasDecrit(String texte, List<String> photos, List<ConsommationDto> notes, LocalDate jour,
        MomentRepas moment, String langue) {

    public boolean sansTexte() {
        return texte == null || texte.isBlank();
    }

    public boolean corrige() {
        return !notes.isEmpty();
    }

    public boolean enAnglais() {
        return "en".equalsIgnoreCase(langue);
    }
}
