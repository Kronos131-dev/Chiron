package com.kronos.chiron.seance.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.MeilleureSerieDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PassagePrecedentServiceTest {

    private static final LocalDateTime HIER = LocalDateTime.of(2026, 12, 22, 18, 0);

    @Mock
    private ExerciceRepository exerciceRepository;
    @Mock
    private SeanceMapper seanceMapper;
    private PassagePrecedentServiceImpl service;

    @BeforeEach
    void setUp() {
        service = new PassagePrecedentServiceImpl(exerciceRepository, seanceMapper,
                Clock.fixed(Instant.parse("2026-12-23T12:00:00Z"), ZoneOffset.UTC));
    }

    private static Exercice aLaPoulie(LocalDateTime quand, Long salleId, Serie... series) {
        Exercice exercice = passage(quand, series);
        exercice.getSeance().setSalleId(salleId);
        exercice.setDefinition(ExerciceDefinition.builder().id(7L).typeEquipement(TypeEquipement.POULIE).build());
        return exercice;
    }

    private static Exercice passage(LocalDateTime quand, Serie... series) {
        return Exercice.builder().seance(Seance.builder().startTime(quand).build()).series(List.of(series)).build();
    }

    private static Serie serie(double poids, int reps) {
        return Serie.builder().poids(poids).nombreReps(reps).build();
    }

    @Test
    void dernierPassage_plusieursSeances_rendLaPlusRecenteEtLesRecordsDeToutes() {
        // Given
        Exercice hier = passage(HIER, serie(80, 5));
        Exercice ancien = passage(HIER.minusMonths(6), serie(90, 1), serie(75, 12));
        ExerciceDto dto = new ExerciceDto(1L, "Squat", null, 7L, List.of(), null, null, null, null, false, null);
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of(hier, ancien));
        when(seanceMapper.toExerciceDto(hier)).thenReturn(dto);

        // When
        PassagePrecedentDto passage = service.dernierPassage("alice", 7L).orElseThrow();

        // Then
        assertThat(passage.quand()).isEqualTo(HIER);
        assertThat(passage.exercice()).isEqualTo(dto);
        assertThat(passage.chargeMax()).isEqualTo(90);
        assertThat(passage.meilleur1Rm()).isCloseTo(92.25, within(0.02));
    }

    @Test
    void dernierPassage_faconDeNoterChangee_exprimeLesRecordsDansLaDerniere() {
        // Given
        Exercice parHaltere = passage(HIER, serie(28, 1));
        parHaltere.setCharges(2);
        Exercice auTotal = passage(HIER.minusMonths(1), serie(60, 1));
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of(parHaltere, auTotal));

        // When / Then
        assertThat(service.dernierPassage("alice", 7L).orElseThrow().chargeMax()).isEqualTo(30);
    }

    @Test
    void dernierPassage_auPoidsDuCorps_rendLeMeilleurNombreDeReps() {
        // Given
        when(exerciceRepository.findPassages("alice", 7L))
                .thenReturn(
                        List.of(passage(HIER, serie(0, 9), serie(10, 12)), passage(HIER.minusDays(3), serie(0, 11))));

        // When / Then
        assertThat(service.dernierPassage("alice", 7L).orElseThrow().repsSansCharge()).isEqualTo(11);
    }

    @Test
    void dernierPassage_derniereSeanceSansSerie_remonteALaPrecedente() {
        // Given
        Exercice vide = passage(HIER);
        Exercice complet = passage(HIER.minusDays(7), serie(60, 8));
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of(vide, complet));
        when(seanceMapper.toExerciceDto(any())).thenReturn(null);

        // When / Then
        assertThat(service.dernierPassage("alice", 7L)).map(PassagePrecedentDto::quand).contains(HIER.minusDays(7));
    }

    @Test
    void dernierPassage_aLaPoulie_separeLesSallesEtGardeLeMieuxDeToutes() {
        // Given
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of(
                aLaPoulie(HIER, 1L, serie(60, 10)),
                aLaPoulie(HIER.minusDays(5), 1L, serie(80, 8)),
                aLaPoulie(HIER.minusMonths(3), 2L, serie(45, 10)),
                aLaPoulie(HIER.minusMonths(4), null, serie(50, 10))));

        // When
        PassagePrecedentDto passage = service.dernierPassage("alice", 7L).orElseThrow();

        // Then
        assertThat(passage.changeSelonLaSalle()).isTrue();
        assertThat(passage.salleId()).isEqualTo(1L);
        assertThat(passage.parSalle()).extracting(PassagePrecedentDto::salleId).containsExactly(1L, 2L);
        assertThat(passage.dans(1L).orElseThrow().chargeMax()).isEqualTo(80);
        assertThat(passage.dans(2L).orElseThrow().chargeMax()).isEqualTo(45);
        assertThat(passage.dans(2L).orElseThrow().quand()).isEqualTo(HIER.minusMonths(3));
        assertThat(passage.dans(3L)).isEmpty();
        assertThat(passage.mieux())
                .isEqualTo(new MeilleureSerieDto(80, 8, 1, false, HIER.minusDays(5), 1L));
    }

    @Test
    void dernierPassage_sommetAncien_montreLeMieuxDesTroisDerniersMois() {
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of(
                aLaPoulie(HIER, 1L, serie(60, 10)), aLaPoulie(HIER.minusYears(1), 1L, serie(100, 10))));

        assertThat(service.dernierPassage("alice", 7L).orElseThrow().mieux().poids()).isEqualTo(60);
    }

    @Test
    void dernierPassage_rienDepuisTroisMois_montreLeMieuxDeToujours() {
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of(
                aLaPoulie(HIER.minusMonths(6), 1L, serie(60, 10)),
                aLaPoulie(HIER.minusYears(1), 1L, serie(100, 10))));

        assertThat(service.dernierPassage("alice", 7L).orElseThrow().mieux().poids()).isEqualTo(100);
    }

    @Test
    void dernierPassage_aLaBarre_neDistinguePasLesSalles() {
        Exercice barre = aLaPoulie(HIER, 1L, serie(60, 10));
        barre.getDefinition().setTypeEquipement(TypeEquipement.BARRE);
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of(barre));

        PassagePrecedentDto passage = service.dernierPassage("alice", 7L).orElseThrow();

        assertThat(passage.changeSelonLaSalle()).isFalse();
        assertThat(passage.mieux()).isNull();
    }

    @Test
    void dernierPassage_exerciceJamaisFait_estVide() {
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of());

        assertThat(service.dernierPassage("alice", 7L)).isEmpty();
    }
}
