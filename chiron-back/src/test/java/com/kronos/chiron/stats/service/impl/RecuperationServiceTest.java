package com.kronos.chiron.stats.service.impl;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.stats.dto.MuscleRecuperationDto;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.LocalDateTime;
import java.time.ZoneOffset;
import java.util.List;
import java.util.stream.IntStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RecuperationServiceTest {

    private static final LocalDateTime MAINTENANT = LocalDateTime.of(2026, 12, 22, 18, 0);

    @Mock
    private SeanceRepository seanceRepository;

    private RecuperationServiceImpl recuperationService;

    @BeforeEach
    void setUp() {
        recuperationService = new RecuperationServiceImpl(seanceRepository,
                Clock.fixed(MAINTENANT.toInstant(ZoneOffset.UTC), ZoneOffset.UTC));
    }

    @Test
    void getRecuperation_rightAfterAFullLoad_isAtFullHeat() {
        // Given
        givenSeances(seance(MAINTENANT, MuscleGroup.PECTORAUX, 10));

        // When
        List<MuscleRecuperationDto> muscles = recuperationService.getRecuperation("alice");

        // Then
        assertThat(muscles).singleElement().satisfies(muscle -> {
            assertThat(muscle.muscle()).isEqualTo("PECTORAUX");
            assertThat(muscle.chaleur()).isEqualTo(1);
            assertThat(muscle.pretDansHeures()).isEqualTo(58);
        });
    }

    @Test
    void getRecuperation_coolsSmallMusclesFasterThanBigOnes() {
        // Given
        LocalDateTime hier = MAINTENANT.minusHours(24);
        givenSeances(seance(hier, MuscleGroup.QUADRICEPS, 10), seance(hier, MuscleGroup.BICEPS, 10));

        // When
        List<MuscleRecuperationDto> muscles = recuperationService.getRecuperation("alice");

        // Then
        assertThat(muscles).extracting(MuscleRecuperationDto::muscle).containsExactly("QUADRICEPS", "BICEPS");
        assertThat(muscles).extracting(MuscleRecuperationDto::chaleur).containsExactly(0.67, 0.5);
    }

    @Test
    void getRecuperation_addsUpTwoSessionsWithoutEverExceedingFullHeat() {
        // Given
        givenSeances(seance(MAINTENANT.minusHours(36), MuscleGroup.DOS, 10), seance(MAINTENANT, MuscleGroup.DOS, 5));

        // When
        MuscleRecuperationDto dos = recuperationService.getRecuperation("alice").getFirst();

        // Then
        assertThat(dos.chaleur()).isEqualTo(0.75);
        assertThat(dos.series()).isEqualTo(15);
        assertThat(dos.derniereFois()).isEqualTo(MAINTENANT);
    }

    @Test
    void getRecuperation_twoLightSessions_waitsForTheirCombinedHeatToFade() {
        // Given
        givenSeances(seance(MAINTENANT, MuscleGroup.DOS, 2), seance(MAINTENANT, MuscleGroup.DOS, 2));

        // When
        MuscleRecuperationDto dos = recuperationService.getRecuperation("alice").getFirst();

        // Then
        assertThat(dos.chaleur()).isEqualTo(0.36);
        assertThat(dos.pretDansHeures()).isEqualTo(34);
    }

    @Test
    void getRecuperation_leavesOutCardioAndRecoveredMuscles() {
        // Given
        givenSeances(seance(MAINTENANT, MuscleGroup.CARDIO, 1),
                seance(MAINTENANT.minusHours(50), MuscleGroup.TRICEPS, 8));

        // When / Then
        assertThat(recuperationService.getRecuperation("alice")).isEmpty();
    }

    private void givenSeances(Seance... seances) {
        when(seanceRepository.findFaitesDepuis(eq("alice"), any())).thenReturn(List.of(seances));
    }

    private static Seance seance(LocalDateTime fin, MuscleGroup muscle, int nbSeries) {
        Exercice exercice = new Exercice();
        exercice.setDefinition(ExerciceDefinition.builder().musclePrincipal(muscle).build());
        IntStream.range(0, nbSeries).forEach(i -> exercice.addSerie(new Serie()));
        Seance seance = new Seance();
        seance.setStartTime(fin.minusHours(1));
        seance.setEndTime(fin);
        seance.addExercice(exercice);
        return seance;
    }
}
