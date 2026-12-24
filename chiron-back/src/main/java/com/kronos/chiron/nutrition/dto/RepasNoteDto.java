package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.MomentRepas;

import java.util.List;

public record RepasNoteDto(JourneeDto journee, MomentRepas moment, List<LigneNoteeDto> lignes,
        QuestionRepasDto question) {
}
