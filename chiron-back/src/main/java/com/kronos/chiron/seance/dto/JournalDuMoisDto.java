package com.kronos.chiron.seance.dto;

import java.time.YearMonth;
import java.util.List;

public record JournalDuMoisDto(YearMonth mois, YearMonth premierMois, List<SeanceDto> seances) {
}
