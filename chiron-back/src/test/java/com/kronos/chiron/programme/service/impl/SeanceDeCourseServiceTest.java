package com.kronos.chiron.programme.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SeanceDeCourseServiceTest {

    private static final ExerciceDefinition DEHORS = ExerciceDefinition.builder().nomFr("Course en extérieur")
            .cardioType(CardioType.COURSE_EXTERIEUR).build();

    @Mock
    private SeanceRepository seances;
    @Mock
    private ExerciceDefinitionRepository definitions;
    @Spy
    private Clock clock = Clock.fixed(Instant.parse("2026-12-31T12:00:00Z"), ZoneId.of("Europe/Paris"));

    @InjectMocks
    private SeanceDeCourseServiceImpl seanceDeCourse;

    private final Utilisateur coureur = Utilisateur.builder().id(7L).username("zoe").build();

    private static Seance programme(ExerciceDefinition fiche, int rang) {
        Seance seance = Seance.builder().displayOrder(rang).build();
        seance.addExercice(Exercice.builder().definition(fiche).build());
        return seance;
    }

    @Test
    void offrir_coureurSansSortie_poseLaCourseDevantLesAutresProgrammes() {
        // Given
        Seance essai = programme(ExerciceDefinition.builder().build(), 0);
        Seance sansFiche = programme(null, 1);
        when(seances.findProgrammes("zoe")).thenReturn(List.of(essai, sansFiche));
        when(definitions.findByExternalId("cardio_outdoor_running")).thenReturn(Optional.of(DEHORS));

        // When
        seanceDeCourse.offrir(coureur);

        // Then
        ArgumentCaptor<Seance> offerte = ArgumentCaptor.forClass(Seance.class);
        verify(seances).save(offerte.capture());
        Seance course = offerte.getValue();
        assertThat(course.getTitre()).isEqualTo("Course à pied");
        assertThat(course.getUtilisateur()).isSameAs(coureur);
        assertThat(course.isHistorique()).isFalse();
        assertThat(course.getDisplayOrder()).isZero();
        assertThat(course.getExercices()).singleElement().satisfies(exercice -> {
            assertThat(exercice.getDefinition()).isSameAs(DEHORS);
            assertThat(exercice.getSeries()).hasSize(1);
        });
        assertThat(List.of(essai, sansFiche)).extracting(Seance::getDisplayOrder).containsExactly(1, 2);
    }

    @Test
    void offrir_sortieDejaAuProgramme_neToucheARien() {
        // Given
        Seance sortie = programme(DEHORS, 0);
        when(seances.findProgrammes("zoe")).thenReturn(List.of(sortie));

        // When
        seanceDeCourse.offrir(coureur);

        // Then
        verify(seances, never()).save(any());
        assertThat(sortie.getDisplayOrder()).isZero();
    }

    @Test
    void offrir_ficheAbsente_neCreeRien() {
        // Given
        when(seances.findProgrammes("zoe")).thenReturn(List.of());
        when(definitions.findByExternalId("cardio_outdoor_running")).thenReturn(Optional.empty());

        // When
        seanceDeCourse.offrir(coureur);

        // Then
        verify(seances, never()).save(any());
    }
}
