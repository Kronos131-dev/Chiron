package com.kronos.chiron.seance.dto;

import java.time.LocalDateTime;

public record SeanceOuverteDto(SeanceTelephoneDto seance, LocalDateTime vueLe) {
}
