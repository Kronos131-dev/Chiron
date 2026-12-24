package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.model.Degressif;
import com.kronos.chiron.seance.model.Serie;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

class EcritureSeanceTest {

    @Test
    void lignes_identicalSetsInARow_areGrouped() {
        assertThat(EcritureSeance.lignes(List.of(serie(10, 60), serie(10, 60), serie(8, 62.5), serie(10, 60))))
                .containsExactly("2 × 10 à 60 kg", "8 à 62,5 kg", "10 à 60 kg");
    }

    @Test
    void serie_bodyWeight_showsOnlyTheRepetitions() {
        assertThat(EcritureSeance.serie(serie(12, 0))).isEqualTo("12 reps");
    }

    @Test
    void serie_dropsAndComment_areKept() {
        Serie serie = serie(8, 80);
        serie.setCommentaire(" dur ");
        serie.setDegressifs(List.of(Degressif.builder().nombreReps(6).poids(60).build()));

        assertThat(EcritureSeance.serie(serie)).isEqualTo("8 à 80 kg puis 6 à 60 kg (dur)");
    }

    @Test
    void serie_cardio_givesTimeAndDistance() {
        Serie course = Serie.builder().dureeMin(25.0).distanceM(5000.0).allureKmh(12.0).build();

        assertThat(EcritureSeance.serie(course)).isEqualTo("25 min, 5 km, 12 km/h");
    }

    private static Serie serie(int reps, double poids) {
        return Serie.builder().nombreReps(reps).poids(poids).build();
    }
}
