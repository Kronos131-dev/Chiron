package com.kronos.chiron.seance.dto;

import java.util.List;

public record CommandeSeanceDto(boolean question, String reponse, List<ActionSeanceDto> actions) {
}
