package com.kronos.chiron.seance.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import java.time.LocalDateTime;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class PassagePrecedentServiceTest {

    private static final LocalDateTime HIER = LocalDateTime.of(2026, 12, 22, 18, 0);

    @Mock
    private ExerciceRepository exerciceRepository;
    @Mock
    private SeanceMapper seanceMapper;
    @InjectMocks
    private PassagePrecedentServiceImpl service;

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
        assertThat(passage.meilleur1Rm()).isCloseTo(108, within(0.01));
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
    void dernierPassage_exerciceJamaisFait_estVide() {
        when(exerciceRepository.findPassages("alice", 7L)).thenReturn(List.of());

        assertThat(service.dernierPassage("alice", 7L)).isEmpty();
    }
}
