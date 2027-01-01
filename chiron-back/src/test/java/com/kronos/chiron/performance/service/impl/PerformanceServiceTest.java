package com.kronos.chiron.performance.service.impl;

import java.time.ZoneId;
import java.time.LocalDate;
import java.time.Instant;
import java.time.Clock;
import org.mockito.Spy;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import org.springframework.web.ErrorResponseException;

import org.springframework.http.HttpStatus;

import com.kronos.chiron.seance.model.ExerciseType;

import com.kronos.chiron.utilisateur.model.Sexe;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import com.kronos.chiron.performance.model.PerformanceRecord;
import com.kronos.chiron.performance.model.PerformanceTier;

import com.kronos.chiron.performance.dto.ExercisePerformanceDto;
import com.kronos.chiron.performance.dto.PerformanceRecordDto;
import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.performance.persistence.PerformanceRecordRepository;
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
import java.util.Map;
import java.util.Optional;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PerformanceServiceTest {

    @Mock
    private PerformanceRecordRepository performanceRecordRepository;
    @Mock
    private UtilisateurRepository utilisateurRepository;

    @Mock
    private PeseeService peseeService;
    @Spy
    private Clock clock = Clock.fixed(Instant.parse("2026-08-16T10:00:00Z"), ZoneId.of("Europe/Paris"));

    @InjectMocks
    private PerformanceServiceImpl performanceService;

    private Utilisateur user;

    @BeforeEach
    void setUp() {
        user = Utilisateur.builder()
                .id(1L)
                .username("athlete")
                .poidsCorps(80.0)
                .build();
        when(utilisateurRepository.findByUsername("athlete")).thenReturn(Optional.of(user));
        when(performanceRecordRepository.findFirstByUtilisateurIdAndExerciseTypeOrderByRecordedAtDesc(any(), any()))
                .thenReturn(Optional.empty());
    }

    // --- calculateRm1 ---

    @Test
    void calculateRm1_barbellExercise_usesBarWeight() {
        double rm1 = performanceService.calculateRm1(ExerciseType.DEVELOPPE_COUCHE, 100.0, 5, 80.0);
        // 100 * (36 / (37 - 5)) = 100 * 36/32 = 112.5
        assertThat(rm1).isCloseTo(112.5, within(0.1));
    }

    @Test
    void calculateRm1_bodyweightExercise_addsPoidsCorporel() {
        // TRACTIONS: effectiveWeight = lest(0) + bodyweight(80) = 80; 8 reps → hybrid log
        double rm1 = performanceService.calculateRm1(ExerciseType.TRACTIONS, 0.0, 8, 80.0);
        // 80 * (1.125 + 0.12 * ln(8/5)) ≈ 94.51
        assertThat(rm1).isCloseTo(94.51, within(0.1));
    }

    @Test
    void calculateRm1_bodyweightWithExtraWeight_addsLest() {
        // TRACTIONS: lest=20, poidsCorps=80 → effectiveWeight=100; 5 reps
        double rm1 = performanceService.calculateRm1(ExerciseType.TRACTIONS, 20.0, 5, 80.0);
        assertThat(rm1).isCloseTo(112.5, within(0.1));
    }

    @Test
    void calculateRm1_bodyweightLongSet_capsAt12RepsUniformly() {
        double rm1_15reps = performanceService.calculateRm1(ExerciseType.TRACTIONS, 0.0, 15, 80.0);
        double rm1_12reps = performanceService.calculateRm1(ExerciseType.TRACTIONS, 0.0, 12, 80.0);
        assertThat(rm1_15reps).isEqualTo(rm1_12reps);

        // No discontinuity between 0 kg and 0.5 kg added weight
        double rm1_halfKg = performanceService.calculateRm1(ExerciseType.TRACTIONS, 0.5, 12, 80.0);
        assertThat(rm1_halfKg - rm1_12reps).isLessThan(1.0);
    }

    @Test
    void calculateRm1_bodyweightNullBodyweight_usesOnlyLest() {
        double rm1 = performanceService.calculateRm1(ExerciseType.TRACTIONS, 30.0, 5, null);
        assertThat(rm1).isCloseTo(30.0 * 36.0 / 32.0, within(0.01));
    }

    // --- tierForRatio (DOTS & Sexe) ---

    @Test
    void tierForRatio_nullRatio_returnsEphebe() {
        assertThat(performanceService.tierForRatio(ExerciseType.DEVELOPPE_COUCHE, null))
                .isEqualTo(PerformanceTier.EPHEBE);
    }

    @Test
    void tierForRatio_belowAllThresholds_returnsEphebe() {
        // Bench Homme: first threshold is 38.6 DOTS
        assertThat(performanceService.tierForRatio(ExerciseType.DEVELOPPE_COUCHE, 30.0))
                .isEqualTo(PerformanceTier.EPHEBE);
    }

    @Test
    void tierForRatio_aboveFirstThreshold_returnsArgonaute() {
        // Bench Homme: Argonaute >= 38.6; below 46.9 for Hoplite
        assertThat(performanceService.tierForRatio(ExerciseType.DEVELOPPE_COUCHE, 42.0))
                .isEqualTo(PerformanceTier.ARGONAUTE);
    }

    @Test
    void tierForRatio_aboveAllThresholds_returnsOlympien() {
        // Bench Homme: Olympien >= 88.3
        assertThat(performanceService.tierForRatio(ExerciseType.DEVELOPPE_COUCHE, 95.0))
                .isEqualTo(PerformanceTier.OLYMPIEN);
    }

    @Test
    void tierForRatio_squat_exactThreshold_returnsTier() {
        // Squat Homme: Spartiate >= 82.7 DOTS
        assertThat(performanceService.tierForRatio(ExerciseType.SQUAT, 82.7))
                .isEqualTo(PerformanceTier.SPARTIATE);
    }

    @Test
    void tierForRatio_femme_usesFemaleThresholdsOnStrengthAndRunning() {
        // Bench: 40.0 DOTS is Myrmidon for Femme (>= 39.9), Argonaute for Homme (>= 38.6, < 46.9)
        assertThat(performanceService.tierForRatio(ExerciseType.DEVELOPPE_COUCHE, 40.0,
                Sexe.FEMME)).isEqualTo(PerformanceTier.MYRMIDON);
        assertThat(performanceService.tierForRatio(ExerciseType.DEVELOPPE_COUCHE, 40.0,
                Sexe.HOMME)).isEqualTo(PerformanceTier.ARGONAUTE);

        // 5 km at 16.2 km/h: Olympien for Femme, Dieu for Homme
        assertThat(performanceService.tierForRatio(ExerciseType.COURSE_5KM, 16.2,
                Sexe.FEMME)).isEqualTo(PerformanceTier.OLYMPIEN);
        assertThat(performanceService.tierForRatio(ExerciseType.COURSE_5KM, 16.2,
                Sexe.HOMME)).isEqualTo(PerformanceTier.DIEU);
    }

    @Test
    void getSummary_pullups20kgFor12RepsAt80kg_staysSpartiateNotOlympien() {
        user.setSexe(Sexe.HOMME);
        PerformanceRecord record = PerformanceRecord.builder()
                .exerciseType(ExerciseType.TRACTIONS)
                .poids(20.0)
                .nombreReps(12)
                .rm1Estime(144.0)
                .ratioPerformance(1.80)
                .recordedAt(LocalDateTime.now())
                .build();
        when(performanceRecordRepository.findLatestPerExerciseTypeForUsers(List.of(1L))).thenReturn(List.of(record));

        PerformanceSummaryDto summary = performanceService.getSummary("athlete");

        ExercisePerformanceDto tractions = summary.getExercises().stream()
                .filter(e -> "TRACTIONS".equals(e.getExerciseType()))
                .findFirst().orElseThrow();
        assertThat(summary.getSexe()).isEqualTo("HOMME");
        assertThat(tractions.getRm1Estime()).isCloseTo(123.01, within(0.05));
        assertThat(tractions.getTier()).isEqualTo(PerformanceTier.SPARTIATE.getNom());
        assertThat(tractions.getSeuils()).hasSize(7);
    }

    // --- getSummary ---

    @Test
    void getSummary_noRecords_returnsEphebeForAllExercises() {
        PerformanceSummaryDto summary = performanceService.getSummary("athlete");

        assertThat(summary.getExercises()).hasSize(ExerciseType.values().length);
        assertThat(summary.getExercises())
                .allMatch(e -> e.getTier().equals(PerformanceTier.EPHEBE.getNom()) && e.getSeuils().length == 7);
        assertThat(summary.getOverallTier()).isEqualTo(PerformanceTier.EPHEBE.getNom());
    }

    @Test
    void getSummary_userNotFound_throwsException() {
        when(utilisateurRepository.findByUsername("unknown")).thenReturn(Optional.empty());
        assertThatThrownBy(() -> performanceService.getSummary("unknown"))
                .isInstanceOf(RuntimeException.class)
                .hasMessageContaining("introuvable");
    }

    // --- getPaliers ---

    @Test
    void getPaliers_severalAthletes_ranksEachOnTheirOwnRecords() {
        // Given
        Utilisateur debutant = Utilisateur.builder().id(2L).username("debutant").build();
        List<PerformanceRecord> courses = Stream.of(ExerciseType.COURSE_5KM, ExerciseType.COURSE_10KM)
                .map(type -> PerformanceRecord.builder().utilisateur(user).exerciseType(type).ratioPerformance(30.0)
                        .recordedAt(LocalDateTime.now()).build())
                .toList();
        when(performanceRecordRepository.findLatestPerExerciseTypeForUsers(List.of(1L, 2L))).thenReturn(courses);

        // When
        Map<Long, PerformanceTier> paliers = performanceService.getPaliers(List.of(user, debutant));

        // Then
        assertThat(paliers.get(1L).getLevel()).isGreaterThan(PerformanceTier.EPHEBE.getLevel());
        assertThat(paliers).containsEntry(2L, PerformanceTier.EPHEBE);
    }

    @Test
    void getPaliers_nobody_asksNothing() {
        assertThat(performanceService.getPaliers(List.of())).isEmpty();
        verifyNoInteractions(performanceRecordRepository);
    }

    // --- addRecord ---

    @Test
    void addRecord_validData_savesRecord() {
        PerformanceRecordDto dto = PerformanceRecordDto.builder().exerciseType("DEVELOPPE_COUCHE").poids(100.0)
                .nombreReps(5).build();
        when(performanceRecordRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        performanceService.addRecord("athlete", dto);

        verify(performanceRecordRepository)
                .saveAndFlush(argThat(r -> r.getExerciseType() == ExerciseType.DEVELOPPE_COUCHE &&
                        r.getPoids() == 100.0 &&
                        r.getNombreReps() == 5));
    }

    @Test
    void addRecord_invalidReps_zero_throwsException() {
        PerformanceRecordDto dto = PerformanceRecordDto.builder().exerciseType("SQUAT").poids(100.0).nombreReps(0)
                .build();
        assertThatThrownBy(() -> performanceService.addRecord("athlete", dto))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void addRecord_invalidReps_tooHigh_throwsException() {
        PerformanceRecordDto dto = PerformanceRecordDto.builder().exerciseType("SQUAT").poids(100.0).nombreReps(37)
                .build();
        assertThatThrownBy(() -> performanceService.addRecord("athlete", dto))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void addRecord_unknownExerciseType_throwsException() {
        PerformanceRecordDto dto = PerformanceRecordDto.builder().exerciseType("UNKNOWN_EX").poids(100.0).nombreReps(5)
                .build();
        assertThatThrownBy(() -> performanceService.addRecord("athlete", dto))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST))
                .hasMessageContaining("UNKNOWN_EX");
    }

    @Test
    void addRecord_withBodyweight_computesRatio() {
        PerformanceRecordDto dto = PerformanceRecordDto.builder().exerciseType("DEVELOPPE_COUCHE").poids(80.0)
                .nombreReps(1).build();
        when(performanceRecordRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        performanceService.addRecord("athlete", dto);

        verify(performanceRecordRepository)
                .saveAndFlush(argThat(r -> r.getRatioPerformance() != null && r.getRatioPerformance() > 0));
    }

    @Test
    void addRecord_noBodyweight_ratioIsNull() {
        user.setPoidsCorps(null);
        PerformanceRecordDto dto = PerformanceRecordDto.builder().exerciseType("DEVELOPPE_COUCHE").poids(80.0)
                .nombreReps(1).build();
        when(performanceRecordRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        performanceService.addRecord("athlete", dto);

        verify(performanceRecordRepository).saveAndFlush(argThat(r -> r.getRatioPerformance() == null));
    }

    // --- addRecord : les courses ---

    // WHY: un chrono ne se compare pas à un poids de corps. La vitesse moyenne tient lieu de
    // ratio, et le classement fonctionne pour un athlète qui n'a jamais renseigné sa masse.
    @Test
    void addRecord_course_storesTimeAndSpeedInsteadOfLoad() {
        // Given
        user.setPoidsCorps(null);
        PerformanceRecordDto dto = PerformanceRecordDto.builder()
                .exerciseType("COURSE_5KM").tempsSecondes(1500).build();
        when(performanceRecordRepository.saveAndFlush(any())).thenAnswer(inv -> inv.getArgument(0));

        // When
        performanceService.addRecord("athlete", dto);

        // Then
        verify(performanceRecordRepository).saveAndFlush(argThat(r -> r.getTempsSecondes() == 1500
                && r.getRatioPerformance() == 12.0
                && r.getPoids() == null
                && r.getNombreReps() == null
                && r.getRm1Estime() == null));
    }

    @Test
    void addRecord_courseWithoutTime_throwsException() {
        // Given
        PerformanceRecordDto dto = PerformanceRecordDto.builder().exerciseType("COURSE_10KM").build();

        // When / Then
        assertThatThrownBy(() -> performanceService.addRecord("athlete", dto))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    // WHY: 15 minutes sur 10 km, c'est 40 km/h — une saisie en minutes dans un champ qui attend
    // des secondes, pas une performance.
    @Test
    void addRecord_courseFasterThanTheWorldRecord_throwsException() {
        // Given
        PerformanceRecordDto dto = PerformanceRecordDto.builder()
                .exerciseType("COURSE_10KM").tempsSecondes(900).build();

        // When / Then
        assertThatThrownBy(() -> performanceService.addRecord("athlete", dto))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void tierForRatio_course5kmAtTwelveKilometresPerHour_isMyrmidon() {
        assertThat(performanceService.tierForRatio(ExerciseType.COURSE_5KM, 12.0))
                .isEqualTo(PerformanceTier.MYRMIDON);
    }

    @Test
    void getSummary_courseRecord_keepsSpeedAsRatioWhateverTheBodyweight() {
        // Given
        user.setPoidsCorps(120.0);
        PerformanceRecord course = PerformanceRecord.builder()
                .exerciseType(ExerciseType.COURSE_5KM)
                .tempsSecondes(1500)
                .ratioPerformance(12.0)
                .recordedAt(LocalDateTime.now())
                .build();
        when(performanceRecordRepository.findLatestPerExerciseTypeForUsers(List.of(1L))).thenReturn(List.of(course));

        // When
        PerformanceSummaryDto summary = performanceService.getSummary("athlete");

        // Then
        ExercisePerformanceDto dto = summary.getExercises().stream()
                .filter(e -> "COURSE_5KM".equals(e.getExerciseType()))
                .findFirst()
                .orElseThrow();
        assertThat(dto.getRatioPerformance()).isEqualTo(12.0);
        assertThat(dto.getTempsSecondes()).isEqualTo(1500);
        assertThat(dto.getDistanceKm()).isEqualTo(5.0);
        assertThat(dto.getTierLevel()).isEqualTo(PerformanceTier.MYRMIDON.getLevel());
    }

    // --- updateBodyweight ---

    @Test
    void updateBodyweight_recordsTodaysWeighIn() {
        PerformanceSummaryDto summary = performanceService.updateBodyweight("athlete", 85.0);

        verify(peseeService).peser("athlete", new PeseeDto(LocalDate.of(2026, 8, 16), 85.0));
        assertThat(summary).isNotNull();
    }

    // --- getHistory ---

    @Test
    void getHistory_returnsEmptyList_whenNoRecords() {
        when(performanceRecordRepository.findByUtilisateurIdAndExerciseTypeOrderByRecordedAtDesc(any(), any()))
                .thenReturn(List.of());

        List<ExercisePerformanceDto> history = performanceService.getHistory("athlete", "SQUAT");

        assertThat(history).isEmpty();
    }

    @Test
    void getHistory_invalidExerciseType_throwsException() {
        assertThatThrownBy(() -> performanceService.getHistory("athlete", "INVALID"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void getHistory_mapsRecordsCorrectly() {
        PerformanceRecord record = PerformanceRecord.builder()
                .exerciseType(ExerciseType.SQUAT)
                .poids(120.0)
                .nombreReps(5)
                .rm1Estime(135.0)
                .ratioPerformance(1.5)
                .poidsCorporel(80.0)
                .recordedAt(LocalDateTime.now())
                .build();

        when(performanceRecordRepository.findByUtilisateurIdAndExerciseTypeOrderByRecordedAtDesc(any(), any()))
                .thenReturn(List.of(record));

        List<ExercisePerformanceDto> history = performanceService.getHistory("athlete", "SQUAT");

        assertThat(history).hasSize(1);
        assertThat(history.get(0).getPoids()).isEqualTo(120.0);
        assertThat(history.get(0).getNombreReps()).isEqualTo(5);
    }
}
