package com.kronos.chiron.performance.service;

import com.kronos.chiron.performance.dto.ExercisePerformanceDto;
import com.kronos.chiron.performance.dto.PerformanceRecordDto;
import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.performance.model.PerformanceTier;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.util.*;

public interface PerformanceService {

    PerformanceSummaryDto getSummary(String username);

    Map<Long, PerformanceTier> getPaliers(Collection<Utilisateur> athletes);

    PerformanceSummaryDto addRecord(String username, PerformanceRecordDto dto);

    PerformanceSummaryDto updateBodyweight(String username, Double poidsCorps);

    List<ExercisePerformanceDto> getHistory(String username, String exerciseTypeName);
}
