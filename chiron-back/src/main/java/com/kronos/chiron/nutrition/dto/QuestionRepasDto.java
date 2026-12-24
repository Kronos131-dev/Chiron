package com.kronos.chiron.nutrition.dto;

import java.util.List;

public record QuestionRepasDto(String texte, List<ReponseRepasDto> reponses) {
}
