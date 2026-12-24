package com.kronos.chiron.sante.service;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.TypeActivite;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class DureeActiviteTest {

    private static final LocalDateTime DEBUT = LocalDateTime.of(2026, 12, 21, 9, 0);

    @Test
    void de_longWalkSeenByTheWatch_isKept() {
        assertThat(DureeActivite.de(activite(TypeActivite.MARCHE, null))).contains(Duration.ofHours(6));
    }

    @Test
    void de_longStrengthSeenByTheWatch_isUnknown() {
        assertThat(DureeActivite.de(activite(TypeActivite.MUSCULATION, null))).isEmpty();
    }

    @Test
    void de_chironSession_isJudgedOnItsExercisesNotOnItsType() {
        assertThat(DureeActivite.de(activite(TypeActivite.MUSCULATION, seance(CardioType.COURSE_EXTERIEUR))))
                .contains(Duration.ofHours(6));
        assertThat(DureeActivite.de(activite(TypeActivite.MUSCULATION, seance(null)))).isEmpty();
    }

    private static SanteActivite activite(TypeActivite type, Seance seance) {
        return SanteActivite.builder().typeActivite(type).seance(seance).startTime(DEBUT).endTime(DEBUT.plusHours(6))
                .build();
    }

    private static Seance seance(CardioType cardio) {
        return Seance.builder().exercices(List.of(Exercice.builder()
                .definition(ExerciceDefinition.builder().cardioType(cardio).build()).build())).build();
    }
}
