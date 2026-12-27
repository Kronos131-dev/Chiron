package com.kronos.chiron.utilisateur.service.impl;

import org.mockito.Spy;

import java.time.ZoneId;

import java.time.Clock;

import org.springframework.web.ErrorResponseException;

import org.springframework.http.HttpStatus;

import com.kronos.chiron.fitbit.service.FitbitService;
import com.kronos.chiron.performance.service.PerformanceService;

import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.performance.model.PerformanceTier;
import com.kronos.chiron.seance.dto.SeanceSummaryDto;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.utilisateur.dto.ProfileDto;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.video.service.VideoSerieService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.data.domain.Limit;
import org.springframework.test.util.ReflectionTestUtils;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ProfileServiceTest {

    private static final String PHOTO = "alice_0f8fad5b-d9cb-469f-a165-70867728950e_moi.png";

    @Mock
    private UtilisateurRepository utilisateurRepository;
    @Mock
    private SeanceRepository seanceRepository;
    @Mock
    private PerformanceService performanceService;
    @Mock
    private FitbitService fitbitService;
    @Mock
    private VideoSerieService videoSerieService;
    @TempDir
    private Path dossierDesPhotos;

    @Spy
    private Clock clock = Clock.system(ZoneId.of("Europe/Paris"));

    @InjectMocks
    private ProfileServiceImpl profileService;

    private Utilisateur publicUser;
    private Utilisateur privateUser;
    private Utilisateur requestUser;
    private PerformanceSummaryDto emptyPerf;

    @BeforeEach
    void setUp() {
        publicUser = Utilisateur.builder()
                .id(1L).username("public").isPublic(true).role(Role.USER).build();
        privateUser = Utilisateur.builder()
                .id(2L).username("private").isPublic(false).role(Role.USER).build();
        requestUser = Utilisateur.builder()
                .id(3L).username("requester").isPublic(false).role(Role.USER).build();

        emptyPerf = PerformanceSummaryDto.builder()
                .overallTier("Éphèbe").overallTierLevel(1).build();

        when(seanceRepository.findProgrammes(any()))
                .thenReturn(List.of());
        when(seanceRepository
                .findByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmptyOrderByStartTimeDesc(any(), any()))
                .thenReturn(List.of());
        when(seanceRepository.countTotalSeriesForUserSince(any(), any())).thenReturn(0);
        when(performanceService.getSummary(any())).thenReturn(emptyPerf);
        when(performanceService.getPaliers(any())).thenAnswer(appel -> appel.<Collection<Utilisateur>>getArgument(0)
                .stream().collect(Collectors.toMap(Utilisateur::getId, athlete -> PerformanceTier.EPHEBE)));
    }

    // --- getProfile ---

    // WHY: l'agent crée la séance dès [startSession], avant le moindre exercice. Une séance
    // interactive abandonnée laissait une coquille vide dans les dernières batailles et dans le
    // total, alors que le journal ne la montrait pas.
    @Test
    void getProfile_readsOnlySessionsThatHoldAnExercise() {
        // Given
        when(utilisateurRepository.findByUsername("private")).thenReturn(Optional.of(privateUser));
        when(seanceRepository.findByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmptyOrderByStartTimeDesc(
                "private", Limit.of(6))).thenReturn(List.of(Seance.builder().titre("Push").historique(true).build()));
        when(seanceRepository.countByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmpty("private"))
                .thenReturn(240);

        // When
        ProfileDto dto = profileService.getProfile("private", "private");

        // Then
        assertThat(dto.getHistoriqueRecent()).extracting(SeanceSummaryDto::getTitre).containsExactly("Push");
        assertThat(dto.getTotalSessions()).isEqualTo(240);
        verify(seanceRepository, never()).findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(any());
    }

    @Test
    void getProfile_publicUser_returnsProfile() {
        when(utilisateurRepository.findByUsername("public")).thenReturn(Optional.of(publicUser));
        when(utilisateurRepository.findByUsername("requester")).thenReturn(Optional.of(requestUser));

        ProfileDto dto = profileService.getProfile("public", "requester");

        assertThat(dto.getUsername()).isEqualTo("public");
        assertThat(dto.getIsPublic()).isTrue();
    }

    @Test
    void getProfile_ownProfile_alwaysAccessible() {
        when(utilisateurRepository.findByUsername("private")).thenReturn(Optional.of(privateUser));

        ProfileDto dto = profileService.getProfile("private", "private");

        assertThat(dto.getUsername()).isEqualTo("private");
    }

    @Test
    void getProfile_privateUser_foreignRequester_throwsException() {
        when(utilisateurRepository.findByUsername("private")).thenReturn(Optional.of(privateUser));
        when(utilisateurRepository.findByUsername("requester")).thenReturn(Optional.of(requestUser));

        assertThatThrownBy(() -> profileService.getProfile("private", "requester"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("private");
    }

    @Test
    void exigerProfilVisible_privateUser_onlyRefusesStrangers() {
        when(utilisateurRepository.findByUsername("private")).thenReturn(Optional.of(privateUser));
        when(utilisateurRepository.findByUsername("requester")).thenReturn(Optional.of(requestUser));

        assertThatThrownBy(() -> profileService.exigerProfilVisible("private", "requester"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN));
        assertThatCode(() -> profileService.exigerProfilVisible("private", "private")).doesNotThrowAnyException();
    }

    @Test
    void getProfile_adminRequester_bypassesPrivacy() {
        Utilisateur admin = Utilisateur.builder()
                .id(99L).username("kronos").role(Role.ADMIN).build();
        when(utilisateurRepository.findByUsername("private")).thenReturn(Optional.of(privateUser));
        when(utilisateurRepository.findByUsername("kronos")).thenReturn(Optional.of(admin));

        ProfileDto dto = profileService.getProfile("private", "kronos");

        assertThat(dto.getUsername()).isEqualTo("private");
    }

    @Test
    void getProfile_coachRequester_bypassesPrivacy() {
        Utilisateur coach = Utilisateur.builder()
                .id(5L).username("coach").isPublic(false).role(Role.USER).build();
        privateUser.addCoach(coach);

        when(utilisateurRepository.findByUsername("private")).thenReturn(Optional.of(privateUser));
        when(utilisateurRepository.findByUsername("coach")).thenReturn(Optional.of(coach));

        ProfileDto dto = profileService.getProfile("private", "coach");

        assertThat(dto.getUsername()).isEqualTo("private");
    }

    @Test
    void getProfile_userNotFound_throwsException() {
        when(utilisateurRepository.findByUsername("ghost")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> profileService.getProfile("ghost", "someone"))
                .isInstanceOf(ErrorResponseException.class);
    }

    // --- calculateRank boundaries ---

    @Test
    void getProfile_noSeries_rankIsCitoyen() {
        when(utilisateurRepository.findByUsername("public")).thenReturn(Optional.of(publicUser));
        when(utilisateurRepository.findByUsername("public")).thenReturn(Optional.of(publicUser));

        ProfileDto dto = profileService.getProfile("public", "public");
        assertThat(dto.getRank()).isEqualTo("Citoyen");
    }

    @Test
    void getProfile_50Series_rankIsAthlete() {
        when(seanceRepository.countTotalSeriesForUserSince(any(), any())).thenReturn(50);
        when(utilisateurRepository.findByUsername("public")).thenReturn(Optional.of(publicUser));

        ProfileDto dto = profileService.getProfile("public", "public");
        assertThat(dto.getRank()).isEqualTo("Athlète");
    }

    @Test
    void getProfile_100Series_rankIsSpartiate() {
        when(seanceRepository.countTotalSeriesForUserSince(any(), any())).thenReturn(100);
        when(utilisateurRepository.findByUsername("public")).thenReturn(Optional.of(publicUser));

        ProfileDto dto = profileService.getProfile("public", "public");
        assertThat(dto.getRank()).isEqualTo("Spartiate");
    }

    @Test
    void getProfile_150Series_rankIsHeros() {
        when(seanceRepository.countTotalSeriesForUserSince(any(), any())).thenReturn(150);
        when(utilisateurRepository.findByUsername("public")).thenReturn(Optional.of(publicUser));

        ProfileDto dto = profileService.getProfile("public", "public");
        assertThat(dto.getRank()).isEqualTo("Héros");
    }

    @Test
    void getProfile_200Series_rankIsOlympien() {
        when(seanceRepository.countTotalSeriesForUserSince(any(), any())).thenReturn(200);
        when(utilisateurRepository.findByUsername("public")).thenReturn(Optional.of(publicUser));

        ProfileDto dto = profileService.getProfile("public", "public");
        assertThat(dto.getRank()).isEqualTo("Olympien");
    }

    // --- updateVisibility ---

    @Test
    void updateVisibility_setsFlag() {
        when(utilisateurRepository.findByUsername("alice")).thenReturn(
                Optional.of(Utilisateur.builder().username("alice").build()));

        profileService.updateVisibility("alice", true);

        verify(utilisateurRepository).save(argThat(u -> u.getIsPublic() == Boolean.TRUE));
    }

    // --- addCoach / removeCoach ---

    @Test
    void addCoach_createsRelationship() {
        Utilisateur student = Utilisateur.builder().id(10L).username("student").build();
        Utilisateur coach = Utilisateur.builder().id(11L).username("coach").build();
        when(utilisateurRepository.findByUsername("student")).thenReturn(Optional.of(student));
        when(utilisateurRepository.findByUsername("coach")).thenReturn(Optional.of(coach));

        profileService.addCoach("student", "coach");

        assertThat(student.getCoaches()).contains(coach);
        verify(utilisateurRepository).save(student);
    }

    @Test
    void addCoach_coachNotFound_throwsException() {
        when(utilisateurRepository.findByUsername("student")).thenReturn(
                Optional.of(Utilisateur.builder().username("student").build()));
        when(utilisateurRepository.findByUsername("nobody")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> profileService.addCoach("student", "nobody"))
                .isInstanceOf(ErrorResponseException.class);
    }

    @Test
    void removeCoach_removesRelationship() {
        Utilisateur student = Utilisateur.builder().id(10L).username("student").build();
        Utilisateur coach = Utilisateur.builder().id(11L).username("coach").build();
        student.addCoach(coach);

        when(utilisateurRepository.findByUsername("student")).thenReturn(Optional.of(student));
        when(utilisateurRepository.findByUsername("coach")).thenReturn(Optional.of(coach));

        profileService.removeCoach("student", "coach");

        assertThat(student.getCoaches()).doesNotContain(coach);
    }

    // --- deleteProfile ---

    @Test
    void deleteProfile_ownProfile_revoqueGoogleEtEffaceLaPhoto() throws IOException {
        // Given
        ReflectionTestUtils.setField(profileService, "uploadsDir", dossierDesPhotos.toString());
        Path photo = Files.writeString(dossierDesPhotos.resolve(PHOTO), "image");
        Utilisateur user = Utilisateur.builder().id(1L).username("alice").role(Role.USER).icon(PHOTO).build();
        when(utilisateurRepository.findByUsername("alice")).thenReturn(Optional.of(user));

        // When
        profileService.deleteProfile("alice", "alice");

        // Then
        verify(fitbitService).revoquerAcces(user);
        verify(videoSerieService).effacerCellesDe(1L);
        assertThat(photo).doesNotExist();
    }

    @Test
    void deleteProfile_imageParDefaut_restePourLesAutres() throws IOException {
        // Given
        ReflectionTestUtils.setField(profileService, "uploadsDir", dossierDesPhotos.toString());
        Path commune = Files.writeString(dossierDesPhotos.resolve("default_icon.png"), "image");
        Utilisateur user = Utilisateur.builder().id(1L).username("alice").role(Role.USER).icon("default_icon.png")
                .build();
        when(utilisateurRepository.findByUsername("alice")).thenReturn(Optional.of(user));

        // When
        profileService.deleteProfile("alice", "alice");

        // Then
        assertThat(commune).exists();
    }

    @Test
    void deleteProfile_photoHorsDuDossier_nEffaceRienAilleurs() throws IOException {
        // Given
        Path uploads = Files.createDirectory(dossierDesPhotos.resolve("uploads"));
        Path ailleurs = Files.writeString(dossierDesPhotos.resolve("x_0f8fad5b-d9cb-469f-a165-70867728950e_secret.txt"),
                "secret");
        ReflectionTestUtils.setField(profileService, "uploadsDir", uploads.toString());
        Utilisateur user = Utilisateur.builder().id(1L).username("alice").role(Role.USER)
                .icon("../x_0f8fad5b-d9cb-469f-a165-70867728950e_secret.txt")
                .build();
        when(utilisateurRepository.findByUsername("alice")).thenReturn(Optional.of(user));

        // When
        profileService.deleteProfile("alice", "alice");

        // Then
        assertThat(ailleurs).exists();
    }

    @Test
    void deleteProfile_ownProfile_deletesUser() {
        Utilisateur user = Utilisateur.builder().id(1L).username("alice").role(Role.USER).build();
        when(utilisateurRepository.findByUsername("alice")).thenReturn(Optional.of(user));

        profileService.deleteProfile("alice", "alice");

        verify(utilisateurRepository).delete(user);
    }

    @Test
    void deleteProfile_adminDeletesOther_succeeds() {
        Utilisateur admin = Utilisateur.builder().id(1L).username("kronos").role(Role.ADMIN).build();
        Utilisateur target = Utilisateur.builder().id(2L).username("victim").role(Role.USER).build();
        when(utilisateurRepository.findByUsername("victim")).thenReturn(Optional.of(target));
        when(utilisateurRepository.findByUsername("kronos")).thenReturn(Optional.of(admin));

        profileService.deleteProfile("victim", "kronos");

        verify(utilisateurRepository).delete(target);
    }

    @Test
    void deleteProfile_unauthorizedUser_throwsException() {
        Utilisateur target = Utilisateur.builder().id(2L).username("victim").role(Role.USER).build();
        Utilisateur requester = Utilisateur.builder().id(3L).username("other").role(Role.USER).build();
        when(utilisateurRepository.findByUsername("victim")).thenReturn(Optional.of(target));
        when(utilisateurRepository.findByUsername("other")).thenReturn(Optional.of(requester));

        assertThatThrownBy(() -> profileService.deleteProfile("victim", "other"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        ex -> assertThat(ex.getStatusCode()).isEqualTo(HttpStatus.FORBIDDEN))
                .hasMessageContaining("Access denied");
    }

    // --- getAllProfiles ---

    @Test
    void getAllProfiles_adminSeesAll() {
        Utilisateur admin = Utilisateur.builder().id(1L).username("kronos").role(Role.ADMIN).build();
        when(utilisateurRepository.findByUsername("kronos")).thenReturn(Optional.of(admin));
        when(utilisateurRepository.findAll()).thenReturn(List.of(publicUser, privateUser));

        List<ProfileDto> results = profileService.getAllProfiles("kronos");

        assertThat(results).hasSize(2);
    }

    @Test
    void getAllProfiles_normalUser_seesOnlyPublic() {
        when(utilisateurRepository.findByUsername("requester")).thenReturn(Optional.of(requestUser));
        when(utilisateurRepository.findAll()).thenReturn(List.of(publicUser, privateUser));

        List<ProfileDto> results = profileService.getAllProfiles("requester");

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getUsername()).isEqualTo("public");
        assertThat(results.get(0).getPerformanceTier()).isEqualTo(PerformanceTier.EPHEBE.getNom());
    }

    @Test
    void getAllProfiles_coachSeesPrivateUser() {
        Utilisateur coach = Utilisateur.builder().id(5L).username("coach").isPublic(false).role(Role.USER).build();
        privateUser.addCoach(coach);

        when(utilisateurRepository.findByUsername("coach")).thenReturn(Optional.of(coach));
        when(utilisateurRepository.findAll()).thenReturn(List.of(publicUser, privateUser));

        List<ProfileDto> results = profileService.getAllProfiles("coach");

        assertThat(results).hasSize(2);
    }

    // --- searchProfiles ---

    @Test
    void searchProfiles_adminSeeAll() {
        Utilisateur admin = Utilisateur.builder().id(1L).username("kronos").role(Role.ADMIN).build();
        when(utilisateurRepository.findByUsername("kronos")).thenReturn(Optional.of(admin));
        when(utilisateurRepository.findByUsernameContainingIgnoreCase("a")).thenReturn(
                List.of(publicUser, privateUser));

        List<ProfileDto> results = profileService.searchProfiles("a", "kronos");

        assertThat(results).hasSize(2);
    }

    @Test
    void searchProfiles_normalUser_seesOnlyPublic() {
        when(utilisateurRepository.findByUsername("requester")).thenReturn(Optional.of(requestUser));
        when(utilisateurRepository.findByUsernameContainingIgnoreCase("u")).thenReturn(
                List.of(publicUser, privateUser));

        List<ProfileDto> results = profileService.searchProfiles("u", "requester");

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getUsername()).isEqualTo("public");
    }
}
