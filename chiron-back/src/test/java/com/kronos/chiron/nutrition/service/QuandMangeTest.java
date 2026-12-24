package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.MomentRepas;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class QuandMangeTest {

    private static final LocalDate AUJOURDHUI = LocalDate.of(2026, 12, 24);

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "ce matin deux œufs | PETIT_DEJEUNER",
            "au petit-déj, du skyr | PETIT_DEJEUNER",
            "au déjeuner 200 g de riz | DEJEUNER",
            "Ce midi un burger | DEJEUNER",
            "au goûter une banane | COLLATION",
            "hier soir une pizza | DINER",
            "for dinner, salmon | DINER"})
    void moment_saidInTheSentence_winsOverTheHour(String texte, MomentRepas attendu) {
        assertThat(QuandMange.moment(texte)).contains(attendu);
    }

    @ParameterizedTest
    @CsvSource({"200 g de riz", "'pas de petit déjeuner, et ce midi une salade'"})
    void moment_absentOrAmbiguous_isLeftToTheHour(String texte) {
        assertThat(QuandMange.moment(texte)).isEmpty();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "hier soir une pizza | 2026-12-23", "avant-hier midi des pâtes | 2026-12-22",
            "comme hier | 2026-12-24", "pareil qu'hier | 2026-12-24", "une banane | 2026-12-24"})
    void jour_saidFromToday_movesTheDay(String texte, LocalDate attendu) {
        assertThat(QuandMange.jour(texte, AUJOURDHUI, AUJOURDHUI)).isEqualTo(attendu);
    }

    @Test
    void jour_saidWhileLookingAtAPastDay_staysOnThatDay() {
        LocalDate affiche = AUJOURDHUI.minusDays(4);

        assertThat(QuandMange.jour("hier soir une pizza", affiche, AUJOURDHUI)).isEqualTo(affiche);
    }
}
