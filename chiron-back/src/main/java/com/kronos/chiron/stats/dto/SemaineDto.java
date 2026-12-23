package com.kronos.chiron.stats.dto;

import java.time.LocalDate;
import java.util.List;

public record SemaineDto(
        LocalDate aujourdHui,
        Integer frequenceVisee,
        int nbSeances,
        double tonnage,
        int streakSemaines,
        List<JourSemaineDto> jours,
        List<JourSemaineDto> semainePrecedente) {
}
