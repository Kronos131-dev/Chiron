package com.kronos.chiron.programme.service.impl;

import org.mockito.Spy;

import java.time.ZoneId;

import java.time.Clock;
import java.time.Duration;

import org.springframework.web.ErrorResponseException;

import org.springframework.http.HttpStatus;

import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;

import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import com.kronos.chiron.sante.service.ActiviteEnrichissementService;
import com.kronos.chiron.fitbit.service.FitbitPushService;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.programme.dto.ApercuExerciceDto;
import com.kronos.chiron.programme.dto.PropositionSeanceDto;
import com.kronos.chiron.seance.persistence.SeanceFaite;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ProgrammeServiceTest {

    @Mock
    private SeanceRepository seanceRepository;
    @Mock
    private UtilisateurRepository utilisateurRepository;
    @Mock
    private ActiviteEnrichissementService activiteEnrichissementService;
    @Mock
    private FitbitPushService fitbitPushService;
    @Mock
    private SalleService salles;

    @Spy
    private Clock clock = Clock.system(ZoneId.of("Europe/Paris"));

    @InjectMocks
    private ProgrammeServiceImpl programmeService;

    private Utilisateur owner;
    private Utilisateur otherUser;

    @BeforeEach
    void setUp() {
        owner = Utilisateur.builder().id(1L).username("owner").role(Role.USER).isPublic(true).build();
        otherUser = Utilisateur.builder().id(2L).username("other").role(Role.USER).isPublic(false).build();

        when(seanceRepository.save(any())).thenAnswer(inv -> {
            Seance s = inv.getArgument(0);
            if (s.getId() == null) s.setId(99L);
            return s;
        });
    }

    // --- sauvegarderProgramme (new) ---

    @Test
    void sauvegarderProgramme_newProgramme_savesWithOwner() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        SeanceDto dto = new SeanceDto(null, "Leg Day", null, LocalDateTime.now(clock), null, 1, false, null,
                List.of(new ExerciceDto(null, "Squat", null, null,
                        List.of(new SerieDto(100.0, 5, null, null, null, null, null, null, null, null)), null, null,
                        null,
                        null, false, null)));

        Seance result = programmeService.sauvegarderProgramme("owner", dto);

        verify(seanceRepository).save(argThat(s -> s.getTitre().equals("Leg Day") &&
                s.getUtilisateur().equals(owner) &&
                !s.isHistorique()));
    }

    @Test
    void sauvegarderProgramme_sameKeyTwice_returnsFirstWithoutSaving() {
        // Given
        owner.setId(1L);
        Seance recue = new Seance();
        recue.setId(42L);
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findByUtilisateurIdAndCleEnvoi(1L, "cle-1")).thenReturn(Optional.of(recue));

        // When
        Seance result = programmeService.sauvegarderProgramme("owner", seanceEnvoyee("cle-1"));

        // Then
        assertThat(result.getId()).isEqualTo(42L);
        verify(seanceRepository, never()).save(any());
    }

    @Test
    void sauvegarderProgramme_newKey_keepsItOnTheSession() {
        // Given
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        // When
        programmeService.sauvegarderProgramme("owner", seanceEnvoyee("cle-2"));

        // Then
        verify(seanceRepository).save(argThat(s -> "cle-2".equals(s.getCleEnvoi())));
    }

    private SeanceDto seanceEnvoyee(String cle) {
        return new SeanceDto(null, "Push", null, LocalDateTime.now(clock), LocalDateTime.now(clock), 1, false, null,
                List.of(), null, cle, null, null, null);
    }

    @Test
    void sauvegarderProgramme_noExercices_savesEmptyProgramme() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        SeanceDto dto = new SeanceDto(null, "Empty", null, null, null, null, false, null, List.of());

        programmeService.sauvegarderProgramme("owner", dto);

        verify(seanceRepository).save(argThat(s -> s.getExercices().isEmpty()));
    }

    @Test
    void sauvegarderProgramme_updateExistingByOwner_updatesFields() {
        Seance existing = new Seance();
        existing.setId(5L);
        existing.setTitre("Old");
        existing.setHistorique(false);
        existing.setUtilisateur(owner);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(existing));

        SeanceDto dto = new SeanceDto(5L, "New Title", null, null, null, null, false, null, List.of());

        programmeService.sauvegarderProgramme("owner", dto);

        assertThat(existing.getTitre()).isEqualTo("New Title");
        verify(seanceRepository).save(existing);
    }

    @Test
    void sauvegarderProgramme_updateExisting_assignsDisplayOrderFromDtoPosition() {
        Seance existing = new Seance();
        existing.setId(7L);
        existing.setTitre("Push");
        existing.setHistorique(false);
        existing.setUtilisateur(owner);
        // Pre-populate with exercises in some order to confirm the service clears them.
        Exercice old = new Exercice();
        old.setNom("Old");
        existing.addExercice(old);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(7L)).thenReturn(Optional.of(existing));

        SeanceDto dto = new SeanceDto(7L, "Push", null, null, null, null, false, null,
                List.of(
                        new ExerciceDto(null, "Dips", null, null, List.of(), null, null, null, null, false, null),
                        new ExerciceDto(null, "Bench", null, null, List.of(), null, null, null, null, false, null),
                        new ExerciceDto(null, "Squat", null, null, List.of(), null, null, null, null, false, null)));

        programmeService.sauvegarderProgramme("owner", dto);

        // The persisted Exercice.displayOrder must match the position in the input DTO list,
        // otherwise reordering from the front-end is lost on save.
        assertThat(existing.getExercices())
                .extracting(Exercice::getNom, Exercice::getDisplayOrder)
                .containsExactly(
                        tuple("Dips", 0),
                        tuple("Bench", 1),
                        tuple("Squat", 2));
    }

    @Test
    void sauvegarderProgramme_updateByUnauthorized_throwsException() {
        Seance existing = new Seance();
        existing.setId(5L);
        existing.setUtilisateur(owner);
        existing.setHistorique(false);

        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(otherUser));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(existing));

        SeanceDto dto = new SeanceDto(5L, "Hack", null, null, null, null, false, null, List.of());

        assertThatThrownBy(() -> programmeService.sauvegarderProgramme("other", dto))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("not authorized");
    }

    @Test
    void sauvegarderProgramme_createForAthleteByCoach_ownsTheNewProgramme() {
        Utilisateur coach = Utilisateur.builder().id(3L).username("coach").role(Role.USER).build();
        owner.addCoach(coach);

        when(utilisateurRepository.findByUsername("coach")).thenReturn(Optional.of(coach));
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        SeanceDto dto = new SeanceDto(null, "For my athlete", null, null, null, 0, false, null, List.of());

        programmeService.sauvegarderProgramme("coach", dto, "owner");

        // The new programme must belong to the athlete (`owner`), not the coach.
        verify(seanceRepository).save(argThat(s -> s.getUtilisateur().equals(owner) &&
                s.getTitre().equals("For my athlete")));
    }

    @Test
    void sauvegarderProgramme_createForAthleteByNonCoach_throwsException() {
        // `otherUser` is NOT a coach of `owner` → must be rejected.
        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(otherUser));
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        SeanceDto dto = new SeanceDto(null, "Hack", null, null, null, 0, false, null, List.of());

        assertThatThrownBy(() -> programmeService.sauvegarderProgramme("other", dto, "owner"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("not a coach");

        verify(seanceRepository, never()).save(any());
    }

    @Test
    void sauvegarderProgramme_createForSelf_ignoresForUsername() {
        // forUsername == username → behaves as a normal self-create, no coach check.
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        SeanceDto dto = new SeanceDto(null, "Mine", null, null, null, 0, false, null, List.of());

        programmeService.sauvegarderProgramme("owner", dto, "owner");

        verify(seanceRepository).save(argThat(s -> s.getUtilisateur().equals(owner)));
    }

    @Test
    void sauvegarderProgramme_updateByCoach_succeeds() {
        Utilisateur coach = Utilisateur.builder().id(3L).username("coach").role(Role.USER).build();
        owner.addCoach(coach);

        Seance existing = new Seance();
        existing.setId(5L);
        existing.setUtilisateur(owner);
        existing.setHistorique(false);

        when(utilisateurRepository.findByUsername("coach")).thenReturn(Optional.of(coach));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(existing));

        SeanceDto dto = new SeanceDto(5L, "Coach Edit", null, null, null, null, false, null, List.of());

        programmeService.sauvegarderProgramme("coach", dto);

        verify(seanceRepository).save(any());
    }

    // --- sauvegarderProgramme : déclenchement de l'enrichissement montre ---

    @Test
    void sauvegarderProgramme_newFinishedHistoriqueSession_triggersActiviteEnrichissement() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        programmeService.sauvegarderProgramme("owner", seanceDeMuscuDe(Duration.ofHours(1)));

        verify(activiteEnrichissementService).planifierEnrichissement(any());
        verify(fitbitPushService).pousserSeance(any());
    }

    @Test
    void sauvegarderProgramme_sessionLeftOpenOvernight_isNotSentToTheWatch() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        programmeService.sauvegarderProgramme("owner", seanceDeMuscuDe(Duration.ofHours(11)));

        verify(activiteEnrichissementService).planifierEnrichissement(any());
        verifyNoInteractions(fitbitPushService);
    }

    private SeanceDto seanceDeMuscuDe(Duration duree) {
        LocalDateTime debut = LocalDateTime.now(clock).minus(duree);
        return new SeanceDto(null, "Muscu", null, debut, debut.plus(duree), 1, true, null, List.of());
    }

    @Test
    void sauvegarderProgramme_newFinishedHistoriqueSessionWithoutEndTime_doesNotTrigger() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        SeanceDto dto = new SeanceDto(null, "Muscu", null, LocalDateTime.now(clock), null, 1, true, null,
                List.of());

        programmeService.sauvegarderProgramme("owner", dto);

        verifyNoInteractions(activiteEnrichissementService);
    }

    @Test
    void sauvegarderProgramme_templateResyncAfterFinish_doesNotTrigger() {
        // Deuxième appel que le front envoie après la sauvegarde réelle, pour resynchroniser
        // le modèle source (historique=false) avec les derniers poids/reps.
        Seance template = new Seance();
        template.setId(5L);
        template.setHistorique(false);
        template.setUtilisateur(owner);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(template));

        SeanceDto dto = new SeanceDto(5L, "Muscu", null, null, null, null, false, null, List.of());

        programmeService.sauvegarderProgramme("owner", dto);

        verifyNoInteractions(activiteEnrichissementService);
    }

    @Test
    void sauvegarderProgramme_editExistingHistoriqueEntry_doesNotTrigger() {
        Seance existing = new Seance();
        existing.setId(8L);
        existing.setHistorique(true);
        existing.setEndTime(LocalDateTime.now(clock));
        existing.setUtilisateur(owner);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(8L)).thenReturn(Optional.of(existing));

        SeanceDto dto = new SeanceDto(8L, "Muscu edited", null, null, null, null, true, null, List.of());

        programmeService.sauvegarderProgramme("owner", dto);

        verifyNoInteractions(activiteEnrichissementService);
    }

    @Test
    void sauvegarderProgramme_newTemplate_doesNotTrigger() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        SeanceDto dto = new SeanceDto(null, "Leg Day", null, null, null, null, false, null, List.of());

        programmeService.sauvegarderProgramme("owner", dto);

        verifyNoInteractions(activiteEnrichissementService);
    }

    // --- sauvegarderProgramme : modèle d'origine d'une séance faite ---

    private Seance modele(long id, Utilisateur proprietaire, boolean historique) {
        Seance modele = new Seance();
        modele.setId(id);
        modele.setHistorique(historique);
        modele.setUtilisateur(proprietaire);
        return modele;
    }

    private SeanceDto seanceFaiteDepuis(Long modeleId) {
        return new SeanceDto(null, "Push", null, LocalDateTime.now(clock), LocalDateTime.now(clock), 1, true, null,
                List.of(), modeleId);
    }

    @Test
    void sauvegarderProgramme_newHistoriqueFromOwnTemplate_keepsModeleId() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(modele(5L, owner, false)));

        Seance result = programmeService.sauvegarderProgramme("owner", seanceFaiteDepuis(5L));

        assertThat(result.getModeleId()).isEqualTo(5L);
    }

    @Test
    void sauvegarderProgramme_modeleOfAnotherUser_isIgnored() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(modele(5L, otherUser, false)));

        Seance result = programmeService.sauvegarderProgramme("owner", seanceFaiteDepuis(5L));

        assertThat(result.getModeleId()).isNull();
    }

    @Test
    void sauvegarderProgramme_modeleIdPointingToJournalEntry_isIgnored() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(modele(5L, owner, true)));

        Seance result = programmeService.sauvegarderProgramme("owner", seanceFaiteDepuis(5L));

        assertThat(result.getModeleId()).isNull();
    }

    @Test
    void sauvegarderProgramme_fromAPreparedSession_consumesItWithoutLinking() {
        Seance preparee = modele(5L, owner, false);
        preparee.setPreparee(true);
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(preparee));

        Seance result = programmeService.sauvegarderProgramme("owner", seanceFaiteDepuis(5L));

        assertThat(result.getModeleId()).isNull();
        assertThat(result.isPreparee()).isFalse();
        verify(seanceRepository).delete(preparee);
    }

    @Test
    void sauvegarderProgramme_fromAnotherAthletesPreparedSession_leavesItAlone() {
        Seance preparee = modele(5L, otherUser, false);
        preparee.setPreparee(true);
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(preparee));

        programmeService.sauvegarderProgramme("owner", seanceFaiteDepuis(5L));

        verify(seanceRepository, never()).delete(any());
    }

    @Test
    void sauvegarderProgramme_unknownModeleId_isIgnored() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.empty());

        Seance result = programmeService.sauvegarderProgramme("owner", seanceFaiteDepuis(5L));

        assertThat(result.getModeleId()).isNull();
    }

    @Test
    void sauvegarderProgramme_newTemplateWithModeleId_neverStoresIt() {
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(5L)).thenReturn(Optional.of(modele(5L, owner, false)));
        SeanceDto dto = new SeanceDto(null, "Push", null, null, null, 0, false, null, List.of(), 5L);

        Seance result = programmeService.sauvegarderProgramme("owner", dto);

        assertThat(result.getModeleId()).isNull();
    }

    @Test
    void sauvegarderProgramme_editExistingHistoriqueEntry_keepsItsModeleId() {
        Seance existing = modele(8L, owner, true);
        existing.setEndTime(LocalDateTime.now(clock));
        existing.setModeleId(5L);
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(8L)).thenReturn(Optional.of(existing));
        SeanceDto dto = new SeanceDto(8L, "Push edited", null, null, null, null, true, null, List.of(), 99L);

        Seance result = programmeService.sauvegarderProgramme("owner", dto);

        assertThat(result.getModeleId()).isEqualTo(5L);
    }

    // --- getProgrammes ---

    @Test
    void getProgrammes_returnsListFromRepository() {
        Seance s = new Seance();
        s.setTitre("My Programme");
        when(seanceRepository.findProgrammes("owner"))
                .thenReturn(List.of(s));

        List<Seance> result = programmeService.getProgrammes("owner");

        assertThat(result).hasSize(1);
    }

    // --- reorderProgrammes ---

    @Test
    void reorderProgrammes_byOwner_assignsContiguousPositions() {
        Seance s1 = new Seance();
        s1.setId(10L);
        s1.setUtilisateur(owner);
        s1.setDisplayOrder(5);
        Seance s2 = new Seance();
        s2.setId(20L);
        s2.setUtilisateur(owner);
        s2.setDisplayOrder(2);
        Seance s3 = new Seance();
        s3.setId(30L);
        s3.setUtilisateur(owner);
        s3.setDisplayOrder(7);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findAllById(List.of(30L, 10L, 20L))).thenReturn(List.of(s1, s2, s3));

        programmeService.reorderProgrammes("owner", List.of(30L, 10L, 20L));

        assertThat(s3.getDisplayOrder()).isEqualTo(0);
        assertThat(s1.getDisplayOrder()).isEqualTo(1);
        assertThat(s2.getDisplayOrder()).isEqualTo(2);
    }

    @Test
    void reorderProgrammes_nullOrEmptyList_isNoOp() {
        programmeService.reorderProgrammes("owner", null);
        programmeService.reorderProgrammes("owner", List.of());

        verifyNoInteractions(utilisateurRepository);
        verify(seanceRepository, never()).findAllById(any());
    }

    @Test
    void reorderProgrammes_missingProgramme_throwsException() {
        Seance s1 = new Seance();
        s1.setId(10L);
        s1.setUtilisateur(owner);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findAllById(List.of(10L, 99L))).thenReturn(List.of(s1));

        assertThatThrownBy(() -> programmeService.reorderProgrammes("owner", List.of(10L, 99L)))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND))
                .hasMessageContaining("not found");
    }

    @Test
    void reorderProgrammes_byUnauthorizedUser_throwsException() {
        Seance s1 = new Seance();
        s1.setId(10L);
        s1.setUtilisateur(owner);
        s1.setDisplayOrder(0);

        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(otherUser));
        when(seanceRepository.findAllById(List.of(10L))).thenReturn(List.of(s1));

        assertThatThrownBy(() -> programmeService.reorderProgrammes("other", List.of(10L)))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("Access denied");

        assertThat(s1.getDisplayOrder()).isEqualTo(0);
    }

    @Test
    void reorderProgrammes_byCoach_succeeds() {
        Utilisateur coach = Utilisateur.builder().id(3L).username("coach").role(Role.USER).build();
        owner.addCoach(coach);

        Seance s1 = new Seance();
        s1.setId(10L);
        s1.setUtilisateur(owner);
        s1.setDisplayOrder(7);

        when(utilisateurRepository.findByUsername("coach")).thenReturn(Optional.of(coach));
        when(seanceRepository.findAllById(List.of(10L))).thenReturn(List.of(s1));

        programmeService.reorderProgrammes("coach", List.of(10L));

        assertThat(s1.getDisplayOrder()).isEqualTo(0);
    }

    @Test
    void reorderProgrammes_byAdmin_succeeds() {
        Utilisateur admin = Utilisateur.builder().id(9L).username("admin").role(Role.ADMIN).build();
        Seance s1 = new Seance();
        s1.setId(10L);
        s1.setUtilisateur(owner);
        s1.setDisplayOrder(3);
        Seance s2 = new Seance();
        s2.setId(20L);
        s2.setUtilisateur(owner);
        s2.setDisplayOrder(4);

        when(utilisateurRepository.findByUsername("admin")).thenReturn(Optional.of(admin));
        when(seanceRepository.findAllById(List.of(20L, 10L))).thenReturn(List.of(s1, s2));

        programmeService.reorderProgrammes("admin", List.of(20L, 10L));

        assertThat(s2.getDisplayOrder()).isEqualTo(0);
        assertThat(s1.getDisplayOrder()).isEqualTo(1);
    }

    @Test
    void reorderProgrammes_mixedOwners_rejectsIfAnyUnauthorized() {
        Seance mine = new Seance();
        mine.setId(10L);
        mine.setUtilisateur(owner);
        mine.setDisplayOrder(0);
        Seance theirs = new Seance();
        theirs.setId(20L);
        theirs.setUtilisateur(otherUser);
        theirs.setDisplayOrder(1);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findAllById(List.of(10L, 20L))).thenReturn(List.of(mine, theirs));

        assertThatThrownBy(() -> programmeService.reorderProgrammes("owner", List.of(10L, 20L)))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("Access denied");
    }

    // --- getProgrammeById ---

    @Test
    void getProgrammeById_ownerAccess_returnsSeance() {
        Seance seance = new Seance();
        seance.setId(10L);
        seance.setUtilisateur(owner);

        when(seanceRepository.findById(10L)).thenReturn(Optional.of(seance));
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        Seance result = programmeService.getProgrammeById(10L, "owner");

        assertThat(result).isEqualTo(seance);
    }

    @Test
    void getProgrammeById_foreignPublicProfile_returnsSeance() {
        Seance seance = new Seance();
        seance.setId(10L);
        seance.setUtilisateur(owner); // owner is public

        when(seanceRepository.findById(10L)).thenReturn(Optional.of(seance));
        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(otherUser));

        Seance result = programmeService.getProgrammeById(10L, "other");

        assertThat(result).isEqualTo(seance);
    }

    @Test
    void getProgrammeById_privateProfile_foreignUser_throwsException() {
        Utilisateur privateOwner = Utilisateur.builder()
                .id(5L).username("priv").role(Role.USER).isPublic(false).build();
        Seance seance = new Seance();
        seance.setId(10L);
        seance.setUtilisateur(privateOwner);

        when(seanceRepository.findById(10L)).thenReturn(Optional.of(seance));
        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(otherUser));

        assertThatThrownBy(() -> programmeService.getProgrammeById(10L, "other"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("private");
    }

    // --- deleteProgramme ---

    @Test
    void deleteProgramme_byOwner_deletes() {
        Seance seance = new Seance();
        seance.setId(10L);
        seance.setUtilisateur(owner);

        when(seanceRepository.findById(10L)).thenReturn(Optional.of(seance));
        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));

        programmeService.deleteProgramme(10L, "owner");

        verify(seanceRepository).delete(seance);
    }

    @Test
    void deleteProgramme_byUnauthorized_throwsException() {
        Seance seance = new Seance();
        seance.setId(10L);
        seance.setUtilisateur(owner);

        when(seanceRepository.findById(10L)).thenReturn(Optional.of(seance));
        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(otherUser));

        assertThatThrownBy(() -> programmeService.deleteProgramme(10L, "other"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("Access denied");
    }

    // --- copyProgramme ---

    @Test
    void copyProgramme_fromPublicProfile_createsDeepCopy() {
        Exercice exo = new Exercice();
        exo.setNom("Bench");
        Serie serie = new Serie();
        serie.setPoids(80.0);
        serie.setNombreReps(5);
        exo.addSerie(serie);

        Seance source = new Seance();
        source.setId(1L);
        source.setTitre("Pull Day");
        source.setUtilisateur(owner); // owner is public
        source.addExercice(exo);

        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(otherUser));
        when(seanceRepository.findById(1L)).thenReturn(Optional.of(source));

        programmeService.copyProgramme(1L, "other");

        verify(seanceRepository).save(argThat(copy -> copy.getTitre().contains("Copie") &&
                copy.getUtilisateur().equals(otherUser) &&
                !copy.getExercices().isEmpty()));
    }

    @Test
    void copyProgramme_fromPrivateProfile_throwsException() {
        Seance source = new Seance();
        source.setId(1L);
        source.setUtilisateur(otherUser); // private (isPublic=false)

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(1L)).thenReturn(Optional.of(source));

        assertThatThrownBy(() -> programmeService.copyProgramme(1L, "owner"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("private");
    }

    @Test
    void copyProgramme_ownProgramme_alwaysAllowed() {
        Seance source = new Seance();
        source.setId(1L);
        source.setTitre("My Prog");
        source.setUtilisateur(owner);

        when(utilisateurRepository.findByUsername("owner")).thenReturn(Optional.of(owner));
        when(seanceRepository.findById(1L)).thenReturn(Optional.of(source));

        programmeService.copyProgramme(1L, "owner");

        verify(seanceRepository).save(any());
    }

    // --- getPropositions ---

    private static Seance modele(long id, String titre) {
        return Seance.builder().id(id).titre(titre).historique(false).build();
    }

    private static SeanceFaite faite(Long modeleId, String titre, int joursAvant) {
        LocalDateTime debut = LocalDateTime.of(2026, 12, 20, 18, 0).minusDays(joursAvant);
        return new SeanceFaite() {
            @Override
            public Long getModeleId() {
                return modeleId;
            }

            @Override
            public String getTitre() {
                return titre;
            }

            @Override
            public LocalDateTime getStartTime() {
                return debut;
            }
        };
    }

    private String titreSuggere(List<Seance> modeles, List<SeanceFaite> faites) {
        when(seanceRepository.findProgrammes("owner"))
                .thenReturn(modeles);
        when(seanceRepository.findFaites(eq("owner"), any())).thenReturn(faites);
        return programmeService.getPropositions("owner").stream()
                .filter(PropositionSeanceDto::suggeree)
                .map(PropositionSeanceDto::titre)
                .collect(Collectors.joining(","));
    }

    @Test
    void getPropositions_noProgramme_returnsEmptyList() {
        assertThat(programmeService.getPropositions("owner")).isEmpty();
    }

    @Test
    void getPropositions_nothingDoneYet_suggestsTheFirstProgramme() {
        assertThat(titreSuggere(List.of(modele(1, "Push"), modele(2, "Pull")), List.of())).isEqualTo("Push");
    }

    @Test
    void getPropositions_lastDoneForTheFirstTime_suggestsTheNextInTheList() {
        assertThat(titreSuggere(
                List.of(modele(1, "Push"), modele(2, "Pull"), modele(3, "Legs")),
                List.of(faite(2L, "Pull", 1), faite(1L, "Push", 3)))).isEqualTo("Legs");
    }

    @Test
    void getPropositions_lastOfTheList_wrapsAroundToTheFirst() {
        assertThat(titreSuggere(
                List.of(modele(1, "Push"), modele(2, "Pull")),
                List.of(faite(2L, "Pull", 1)))).isEqualTo("Push");
    }

    @Test
    void getPropositions_lastAlreadyDoneBefore_suggestsWhatFollowedIt() {
        assertThat(titreSuggere(
                List.of(modele(1, "Push"), modele(2, "Pull"), modele(3, "Legs")),
                List.of(faite(1L, "Push", 1), faite(2L, "Pull", 3), faite(3L, "Legs", 5), faite(1L, "Push", 7))))
                .isEqualTo("Legs");
    }

    @Test
    void getPropositions_sessionWithoutLink_isMatchedByTitle() {
        assertThat(titreSuggere(
                List.of(modele(1, "Push"), modele(2, "Pull")),
                List.of(faite(null, " push ", 1)))).isEqualTo("Pull");
    }

    @Test
    void getPropositions_keepsTheMostRecentDateOfEachProgramme() {
        titreSuggere(List.of(modele(1, "Push")), List.of(faite(1L, "Push", 2), faite(1L, "Push", 9)));

        assertThat(programmeService.getPropositions("owner").getFirst().derniereFois())
                .isEqualTo(LocalDateTime.of(2026, 12, 18, 18, 0));
    }

    @Test
    void getPropositions_describesTheSetsOfEachExercise() {
        Exercice developpe = Exercice.builder().nom("Développé couché")
                .definition(ExerciceDefinition.builder().id(44L).build()).series(List.of(
                        Serie.builder().poids(70).nombreReps(8).build(),
                        Serie.builder().poids(72.5).nombreReps(6).build()))
                .build();
        Exercice course = Exercice.builder().nom("Course").series(List.of(
                Serie.builder().dureeMin(10.0).build(),
                Serie.builder().dureeMin(20.0).build())).build();
        Seance push = Seance.builder().id(1L).titre("Push").historique(false).exercices(List.of(developpe, course))
                .build();

        titreSuggere(List.of(push), List.of());

        assertThat(programmeService.getPropositions("owner").getFirst().exercices()).containsExactly(
                new ApercuExerciceDto(44L, "Développé couché", 2, 6, 8, 72.5, 0),
                new ApercuExerciceDto(null, "Course", 2, 0, 0, 0, 30));
    }
}
