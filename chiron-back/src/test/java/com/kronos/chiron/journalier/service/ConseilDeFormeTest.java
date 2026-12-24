package com.kronos.chiron.journalier.service;

import com.kronos.chiron.journalier.dto.EtatDuJourDto;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.LocalDate;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class ConseilDeFormeTest {

    private static final LocalDate AUJOURD_HUI = LocalDate.of(2026, 9, 10);

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "8   | 5 | 1 | 1 | repos",
            "4.5 | 1 | 1 | 5 | séance légère, 50 à 60 %",
            "8   | 1 | 4 | 5 | séance légère sur d'autres muscles",
            "8   | 4 | 1 | 1 | séance modérée, 70 à 80 %",
            "5.5 | 1 | 1 | 1 | séance modérée",
            "8   | 1 | 1 | 4 | séance lourde possible",
            "8   | 2 | 2 | 3 | séance normale"})
    void pour_lastDay_givesTheMostCautiousAdviceFirst(double sommeil, int fatigue, int courbatures, int energie,
            String attendu) {
        assertThat(ConseilDeForme.pour(List.of(etat(sommeil, fatigue, courbatures, energie))).orElseThrow())
                .startsWith(attendu);
    }

    @Test
    void pour_noData_givesNoAdvice() {
        assertThat(ConseilDeForme.pour(List.of())).isEmpty();
    }

    private static EtatDuJourDto etat(double sommeil, int fatigue, int courbatures, int energie) {
        return new EtatDuJourDto(AUJOURD_HUI, sommeil, fatigue, courbatures, null, energie, null);
    }
}
