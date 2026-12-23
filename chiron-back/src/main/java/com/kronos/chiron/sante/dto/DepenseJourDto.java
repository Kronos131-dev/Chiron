package com.kronos.chiron.sante.dto;

import java.time.LocalDate;
import java.time.LocalDateTime;

public record DepenseJourDto(LocalDate jour, int totales, Integer actives, LocalDateTime releveA) {
}
