package com.kronos.chiron.nutrition.dto;

import java.util.List;

public record RepasAnalyseDto(List<LigneAnalyseeDto> lignes, QuestionRepasDto question) {
}
