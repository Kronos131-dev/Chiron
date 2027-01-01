package com.kronos.chiron.performance.service;

import com.kronos.chiron.utilisateur.model.Sexe;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;

class ScoreDotsTest {

    @Test
    void coefficient_homme_suitLaCourbeOfficielle() {
        assertThat(ScoreDots.coefficient(60.0, Sexe.HOMME)).isCloseTo(0.8440, within(0.001));
        assertThat(ScoreDots.coefficient(80.0, Sexe.HOMME)).isCloseTo(0.6895, within(0.001));
        assertThat(ScoreDots.coefficient(100.0, Sexe.HOMME)).isCloseTo(0.6155, within(0.001));
        assertThat(ScoreDots.coefficient(120.0, Sexe.HOMME)).isCloseTo(0.5743, within(0.001));
    }

    @Test
    void coefficient_femme_suitLaCourbeOfficielle() {
        assertThat(ScoreDots.coefficient(50.0, Sexe.FEMME)).isCloseTo(1.2530, within(0.001));
        assertThat(ScoreDots.coefficient(60.0, Sexe.FEMME)).isCloseTo(1.1085, within(0.001));
        assertThat(ScoreDots.coefficient(75.0, Sexe.FEMME)).isCloseTo(0.9740, within(0.001));
    }

    @Test
    void coefficient_autre_estLaMoyenneHommeEtFemme() {
        double attendu = 0.5 * (ScoreDots.coefficient(70.0, Sexe.HOMME) + ScoreDots.coefficient(70.0, Sexe.FEMME));
        assertThat(ScoreDots.coefficient(70.0, Sexe.AUTRE)).isCloseTo(attendu, within(0.0001));
    }

    @Test
    void coefficient_sexeNull_seReplieSurHomme() {
        assertThat(ScoreDots.coefficient(80.0, null))
                .isEqualTo(ScoreDots.coefficient(80.0, Sexe.HOMME));
    }

    @Test
    void coefficient_borneLesPoidsExtremes() {
        assertThat(ScoreDots.coefficient(30.0, Sexe.HOMME))
                .isEqualTo(ScoreDots.coefficient(40.0, Sexe.HOMME));
        assertThat(ScoreDots.coefficient(250.0, Sexe.HOMME))
                .isEqualTo(ScoreDots.coefficient(210.0, Sexe.HOMME));
        assertThat(ScoreDots.coefficient(180.0, Sexe.FEMME))
                .isEqualTo(ScoreDots.coefficient(150.0, Sexe.FEMME));
    }

    @Test
    void rm1PourScore_estLInverseExactDeScore() {
        double score = ScoreDots.score(120.0, 80.0, Sexe.HOMME);
        assertThat(ScoreDots.rm1PourScore(score, 80.0, Sexe.HOMME)).isCloseTo(120.0, within(0.01));

        double scoreFemme = ScoreDots.score(75.0, 60.0, Sexe.FEMME);
        assertThat(ScoreDots.rm1PourScore(scoreFemme, 60.0, Sexe.FEMME)).isCloseTo(75.0, within(0.01));
    }

    @Test
    void valeursInvalides_rendentZero() {
        assertThat(ScoreDots.coefficient(0.0, Sexe.HOMME)).isZero();
        assertThat(ScoreDots.score(0.0, 80.0, Sexe.HOMME)).isZero();
        assertThat(ScoreDots.score(100.0, -5.0, Sexe.HOMME)).isZero();
        assertThat(ScoreDots.rm1PourScore(0.0, 80.0, Sexe.HOMME)).isZero();
    }
}
