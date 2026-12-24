package com.kronos.chiron.seance.service;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;

class DureeSeanceTest {

    private static final LocalDateTime DEBUT = LocalDateTime.of(2026, 12, 21, 18, 0);

    private static final Exercice SQUAT = exercice(null);
    private static final Exercice RANDONNEE = exercice(CardioType.COURSE_EXTERIEUR);

    @Test
    void de_strengthSessionOfFourHours_isKept() {
        assertThat(DureeSeance.de(seance(Duration.ofHours(4), SQUAT))).contains(Duration.ofHours(4));
    }

    @Test
    void de_strengthSessionBeyondFourHours_isUnknown() {
        assertThat(DureeSeance.de(seance(Duration.ofMinutes(241), SQUAT))).isEmpty();
    }

    @Test
    void de_cardioOnlySession_isKeptUpToADay() {
        assertThat(DureeSeance.de(seance(Duration.ofHours(10), RANDONNEE))).contains(Duration.ofHours(10));
        assertThat(DureeSeance.de(seance(Duration.ofHours(24), RANDONNEE))).contains(Duration.ofHours(24));
        assertThat(DureeSeance.de(seance(Duration.ofMinutes(24 * 60 + 1), RANDONNEE))).isEmpty();
    }

    @Test
    void de_cardioAfterStrength_followsTheStrengthLimit() {
        assertThat(DureeSeance.de(seance(Duration.ofHours(5), SQUAT, RANDONNEE))).isEmpty();
    }

    @Test
    void de_longSessionWithoutExercises_isUnknown() {
        assertThat(DureeSeance.de(seance(Duration.ofHours(5)))).isEmpty();
    }

    @Test
    void de_exerciseWithoutDefinition_countsAsStrength() {
        Exercice libre = Exercice.builder().nom("Libre").build();

        assertThat(DureeSeance.de(seance(Duration.ofHours(5), libre))).isEmpty();
    }

    @Test
    void entre_missingOrReversedDates_isUnknown() {
        assertThat(DureeSeance.entre(null, DEBUT, () -> true)).isEmpty();
        assertThat(DureeSeance.entre(DEBUT, null, () -> true)).isEmpty();
        assertThat(DureeSeance.entre(DEBUT, DEBUT, () -> true)).isEmpty();
        assertThat(DureeSeance.entre(DEBUT, DEBUT.minusHours(1), () -> true)).isEmpty();
    }

    @Test
    void entre_shortSession_neverReadsItsExercises() {
        AtomicBoolean lus = new AtomicBoolean();

        DureeSeance.entre(DEBUT, DEBUT.plusHours(1), () -> lus.getAndSet(true));

        assertThat(lus).isFalse();
    }

    private static Seance seance(Duration duree, Exercice... exercices) {
        return Seance.builder().startTime(DEBUT).endTime(DEBUT.plus(duree)).exercices(List.of(exercices)).build();
    }

    private static Exercice exercice(CardioType cardio) {
        return Exercice.builder().definition(ExerciceDefinition.builder().cardioType(cardio).build()).build();
    }
}
