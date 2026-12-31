package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.ExercicePratiqueDto;
import com.kronos.chiron.seance.dto.JournalDuMoisDto;
import com.kronos.chiron.seance.dto.SeanceDto;

import java.time.YearMonth;
import java.util.List;
import java.util.UUID;

public interface JournalService {

    List<SeanceDto> getSeancesForCurrentWeek(Long utilisateurId);

    int getCurrentWeekNumber();

    List<SeanceDto> getHistorique(String username);

    JournalDuMoisDto getMois(String username, YearMonth demande);

    List<ExercicePratiqueDto> getPratiques(String username);

    ExerciceDto getLastPerformance(String username, Long definitionId);

    void rattacherVideo(String username, Long serieId, UUID videoCle);
}
