package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.DureeFaite;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DureeCompteeServiceImplTest {

    private static final LocalDateTime DEBUT = LocalDateTime.of(2026, 12, 21, 18, 0);

    @Mock
    private SeanceRepository seances;
    @InjectMocks
    private DureeCompteeServiceImpl durees;

    @Test
    void parSeance_sessionLeftOpen_countsForTheUsualDurationOfItsKind() {
        when(seances.findDurees("alice")).thenReturn(List.of(
                faite(Duration.ofMinutes(60), 3), faite(Duration.ofMinutes(75), 1),
                faite(Duration.ofHours(14), 2), faite(Duration.ofHours(6), 0)));

        assertThat(durees.parSeance("alice", List.of(seance(1L, Duration.ofHours(14), null),
                seance(2L, Duration.ofHours(30), CardioType.COURSE_EXTERIEUR),
                seance(3L, Duration.ofMinutes(50), null))))
                .containsEntry(1L, new DureeSeanceDto(68, true))
                .containsEntry(2L, new DureeSeanceDto(360, true))
                .containsEntry(3L, new DureeSeanceDto(50, false));
    }

    @Test
    void parSeance_nothingToCompareWith_leavesTheDurationUnknown() {
        when(seances.findDurees("alice")).thenReturn(List.of(faite(Duration.ofHours(14), 2)));

        assertThat(durees.parSeance("alice", List.of(seance(1L, Duration.ofHours(14), null)))).isEmpty();
    }

    @Test
    void parSeance_noSessionLeftOpen_neverReadsTheHistory() {
        Seance enCours = Seance.builder().id(2L).startTime(DEBUT).build();

        assertThat(durees.parSeance("alice", List.of(seance(1L, Duration.ofMinutes(50), null), enCours)))
                .containsOnlyKeys(1L);
        verifyNoInteractions(seances);
    }

    private static Seance seance(Long id, Duration duree, CardioType cardio) {
        Exercice exercice = Exercice.builder().definition(ExerciceDefinition.builder().cardioType(cardio).build())
                .build();
        return Seance.builder().id(id).startTime(DEBUT).endTime(DEBUT.plus(duree)).exercices(List.of(exercice))
                .build();
    }

    private static DureeFaite faite(Duration duree, long exercicesDeMusculation) {
        return new DureeFaite() {
            @Override
            public LocalDateTime getDebut() {
                return DEBUT;
            }

            @Override
            public LocalDateTime getFin() {
                return DEBUT.plus(duree);
            }

            @Override
            public long getExercicesDeMusculation() {
                return exercicesDeMusculation;
            }
        };
    }
}
