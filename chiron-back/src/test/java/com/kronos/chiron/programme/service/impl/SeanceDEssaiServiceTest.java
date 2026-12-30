package com.kronos.chiron.programme.service.impl;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.util.Optional;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class SeanceDEssaiServiceTest {

    @Mock
    private SeanceRepository seances;
    @Mock
    private ExerciceDefinitionRepository definitions;
    @Spy
    private Clock clock = Clock.fixed(Instant.parse("2026-12-30T12:00:00Z"), ZoneId.of("Europe/Paris"));

    @InjectMocks
    private SeanceDEssaiServiceImpl seanceDEssai;

    private final Utilisateur nouveau = Utilisateur.builder().id(7L).username("zoe").build();

    private Seance offerte() {
        seanceDEssai.offrir(nouveau);
        ArgumentCaptor<Seance> offerte = ArgumentCaptor.forClass(Seance.class);
        verify(seances).save(offerte.capture());
        return offerte.getValue();
    }

    @Test
    void offrir_nouveauCompte_poseUnProgrammeFullBodyComplet() {
        // Given
        when(definitions.findByExternalId(anyString())).thenAnswer(appel -> Optional
                .of(ExerciceDefinition.builder().nomFr("Fiche " + appel.getArgument(0)).charges(2).build()));

        // When
        Seance seance = offerte();

        // Then
        assertThat(seance.getTitre()).isEqualTo("Full body test");
        assertThat(seance.getUtilisateur()).isSameAs(nouveau);
        assertThat(seance.isHistorique()).isFalse();
        assertThat(seance.isPreparee()).isFalse();
        assertThat(seance.getExercices()).extracting(Exercice::getDisplayOrder).containsExactly(0, 1, 2, 3, 4, 5);
        assertThat(seance.getExercices()).allSatisfy(exercice -> {
            assertThat(exercice.getNom()).startsWith("Fiche ");
            assertThat(exercice.getCharges()).isEqualTo(2);
            assertThat(exercice.getSeries()).hasSize(3).allMatch(serie -> serie.getNombreReps() >= 10);
        });
    }

    @Test
    void offrir_ficheAbsente_gardeLesAutresDansLOrdre() {
        // Given
        when(definitions.findByExternalId(anyString()))
                .thenReturn(Optional.of(ExerciceDefinition.builder().nomFr("Fiche").build()));
        when(definitions.findByExternalId("Leg_Press")).thenReturn(Optional.empty());

        // When
        Seance seance = offerte();

        // Then
        assertThat(seance.getExercices()).extracting(Exercice::getDisplayOrder).containsExactly(0, 1, 2, 3, 4);
    }

    @Test
    void offrir_bibliothequeVide_neCreeRien() {
        // Given
        when(definitions.findByExternalId(anyString())).thenReturn(Optional.empty());

        // When
        seanceDEssai.offrir(nouveau);

        // Then
        verify(seances, never()).save(any());
    }
}
