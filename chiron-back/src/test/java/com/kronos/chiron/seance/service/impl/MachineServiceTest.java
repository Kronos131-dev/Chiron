package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.core.ia.DemandeStructuree;
import com.kronos.chiron.core.ia.ModeleStructure;
import com.kronos.chiron.core.ia.service.MesureIa;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.exercice.persistence.NomExercice;
import com.kronos.chiron.salle.dto.MesSallesDto;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.dto.MachineReconnueDto;
import com.kronos.chiron.seance.dto.MachineRequest;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.service.impl.MachineServiceImpl.Reponse;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.time.Clock;
import java.util.List;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.tooManyRequests;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class MachineServiceTest {

    private static final String PHOTO = "data:image/jpeg;base64,AAAA";

    private final ModeleStructure modele = mock(ModeleStructure.class);
    private final MesureIa mesure = mock(MesureIa.class);
    private final UtilisateurRepository utilisateurs = mock(UtilisateurRepository.class);
    private final ExerciceDefinitionRepository definitions = mock(ExerciceDefinitionRepository.class);
    private final ExerciceRepository exercices = mock(ExerciceRepository.class);
    private final SalleService salles = mock(SalleService.class);
    private final MachineServiceImpl service = new MachineServiceImpl(modele, mesure, utilisateurs, definitions,
            exercices, salles, Clock.systemUTC());

    @BeforeEach
    void setUp() {
        when(utilisateurs.findByUsername("alice"))
                .thenReturn(Optional.of(Utilisateur.builder().id(7L).username("alice").build()));
        when(definitions.findNoms()).thenReturn(List.of(new NomExercice(825L, "Presse à cuisses", "Leg Press"),
                new NomExercice(746L, "Curl poulie", "Cable Curl"), new NomExercice(12L, "Hack squat", "Hack Squat")));
        when(exercices.findHabitudes(any(), any(), any())).thenReturn(List.of(746L, 9999L));
        when(salles.lire("alice")).thenReturn(new MesSallesDto(
                List.of(new SalleDto(4L, "Basic", List.of(new SalleExerciceDto(12L, null)), 1, null)), 0, 4L));
    }

    @Test
    void reconnaitre_machine_givesTheExercisesInOrderAndSendsThePhoto() {
        repond("Presse", 1, 3);

        assertThat(service.reconnaitre("alice", new MachineRequest(PHOTO, 4L)))
                .isEqualTo(new MachineReconnueDto("Presse", List.of(825L, 12L)));

        ArgumentCaptor<DemandeStructuree> envoyee = ArgumentCaptor.forClass(DemandeStructuree.class);
        verify(modele).demander(envoyee.capture(), eq(Reponse.class));
        assertThat(envoyee.getValue().photos()).containsExactly(PHOTO);
        assertThat(envoyee.getValue().texte()).isEqualTo("SALLE : 3\nHABITUDES : 2");
        assertThat(envoyee.getValue().consigne()).contains("1 Presse à cuisses | Leg Press");
    }

    @Test
    void reconnaitre_inventedOrRepeatedNumbers_areDropped() {
        repond("Presse", 0, 1, 1, 42, -3);

        assertThat(service.reconnaitre("alice", new MachineRequest(PHOTO, null)).exercices()).containsExactly(825L);
    }

    @Test
    void reconnaitre_noMachineOnThePhoto_proposesNothing() {
        repond(" ", 1);

        assertThat(service.reconnaitre("alice", new MachineRequest(PHOTO, null)))
                .isEqualTo(new MachineReconnueDto(null, List.of()));
    }

    @Test
    void reconnaitre_quotaReached_neverCallsTheModel() {
        doThrow(tooManyRequests("Demain")).when(mesure).verifierQuota(7L);

        assertThatThrownBy(() -> service.reconnaitre("alice", new MachineRequest(PHOTO, null)))
                .hasMessageContaining("Demain");
        verify(modele, never()).demander(any(), any());
    }

    private void repond(String machine, Integer... numeros) {
        when(modele.demander(any(), eq(Reponse.class))).thenReturn(new Reponse("vue", machine, List.of(numeros)));
    }
}
