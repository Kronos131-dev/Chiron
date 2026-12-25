package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.JournalDuMoisDto;
import com.kronos.chiron.seance.dto.SeanceDto;

import java.time.YearMonth;
import java.util.List;

public interface JournalService {

    List<SeanceDto> getSeancesForCurrentWeek(Long utilisateurId);

    int getCurrentWeekNumber();

    List<SeanceDto> getHistorique(String username);

    JournalDuMoisDto getMois(String username, YearMonth demande);

    ExerciceDto getLastPerformance(String username, Long definitionId);
}
