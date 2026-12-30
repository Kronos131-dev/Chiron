package com.kronos.chiron.seance.dto;

import java.util.List;

public record OrdreSeanceDto(Long id, List<ActionSeanceDto> actions, List<RepereExerciceDto> reperes) {
}
