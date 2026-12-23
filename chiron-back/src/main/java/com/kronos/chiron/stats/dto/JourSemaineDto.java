package com.kronos.chiron.stats.dto;

import java.time.LocalDate;
import java.util.List;

public record JourSemaineDto(LocalDate date, double tonnage, List<SeanceDuJourDto> seances) {
}
