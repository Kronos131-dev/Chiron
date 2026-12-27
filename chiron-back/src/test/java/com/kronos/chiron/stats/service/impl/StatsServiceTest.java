package com.kronos.chiron.stats.service.impl;

import com.kronos.chiron.stats.dto.BodyCompositionStatsDto;
import com.kronos.chiron.stats.dto.BodyweightStatsDto;
import com.kronos.chiron.stats.dto.ExerciseListItemDto;
import com.kronos.chiron.stats.dto.ExerciseProgressPointDto;
import com.kronos.chiron.stats.dto.NutritionStatsDto;
import com.kronos.chiron.stats.dto.SeanceDuJourDto;
import com.kronos.chiron.stats.dto.SemaineDto;
import com.kronos.chiron.stats.dto.StatsOverviewDto;
import com.kronos.chiron.stats.dto.WeeklyVolumePointDto;
import org.mockito.Spy;

import java.time.ZoneId;

import java.time.Clock;

import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.seance.model.Degressif;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.DureeSeance;
import com.kronos.chiron.seance.persistence.SeancePassee;
import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.performance.service.PerformanceService;
import com.kronos.chiron.visbody.persistence.BodyCompositionRecordRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.WeekFields;
import java.util.List;
import java.util.stream.Stream;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class StatsServiceTest {

    private static final String USERNAME = "kronos";

    @Mock
    private SeanceRepository seanceRepository;
    @Mock
    private PerformanceService performanceService;
    @Mock
    private JournalAlimentaireService journalAlimentaire;
    @Mock
    private PeseeService peseeService;
    @Mock
    private BodyCompositionRecordRepository bodyCompositionRepo;
    @Mock
    private UtilisateurRepository utilisateurRepository;
    @Mock
    private DureeCompteeService dureeCompteeService;

    @Spy
    private Clock clock = Clock.system(ZoneId.of("Europe/Paris"));

    @InjectMocks
    private StatsServiceImpl statsService;

    private void givenSessions(Seance... sessions) {
        when(seanceRepository.findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(USERNAME))
                .thenReturn(List.of(sessions));
        when(seanceRepository.findJournalEntre(eq(USERNAME), any(), any())).thenAnswer(appel -> commencees(sessions)
                .filter(s -> !s.getStartTime().isBefore(appel.getArgument(1)))
                .filter(s -> s.getStartTime().isBefore(appel.getArgument(2))).toList());
        when(seanceRepository.findFaitesDepuis(eq(USERNAME), any())).thenAnswer(appel -> commencees(sessions)
                .filter(s -> !s.getStartTime().isBefore(appel.getArgument(1))).toList());
        when(seanceRepository.findDebuts(USERNAME))
                .thenReturn(commencees(sessions).map(Seance::getStartTime).toList());
        when(seanceRepository.findPassees(USERNAME))
                .thenReturn(Stream.of(sessions).map(StatsServiceTest::passee).toList());
    }

    private static Stream<Seance> commencees(Seance... sessions) {
        return Stream.of(sessions).filter(s -> s.getStartTime() != null);
    }

    private static SeancePassee passee(Seance seance) {
        return new SeancePassee() {
            @Override
            public LocalDateTime getDebut() {
                return seance.getStartTime();
            }

            @Override
            public LocalDateTime getFin() {
                return seance.getEndTime();
            }

            @Override
            public boolean getDuCardio() {
                return DureeSeance.estDuCardio(seance);
            }
        };
    }

    private void givenEmptySummary() {
        when(performanceService.getSummary(USERNAME)).thenReturn(PerformanceSummaryDto.builder().build());
    }

    private static Serie serie(double poids, int reps, Degressif... degressifs) {
        return Serie.builder().poids(poids).nombreReps(reps).degressifs(List.of(degressifs)).build();
    }

    private static Exercice exercice(String nom, boolean unilateral, TypeEquipement equipement, Serie... series) {
        ExerciceDefinition definition = equipement == null
                ? null
                : ExerciceDefinition.builder().typeEquipement(equipement).build();
        return Exercice.builder()
                .nom(nom)
                .unilateral(unilateral)
                .definition(definition)
                .series(List.of(series))
                .build();
    }

    private static Seance seance(LocalDateTime start, LocalDateTime end, Exercice... exercices) {
        return Seance.builder()
                .id(1L)
                .historique(true)
                .startTime(start)
                .endTime(end)
                .exercices(List.of(exercices))
                .build();
    }

    private LocalDate mondayOfCurrentWeek() {
        return LocalDate.now(clock).with(WeekFields.ISO.dayOfWeek(), 1);
    }

    @Test
    void getOverview_noSessions_returnsZeroedCounters() {
        givenSessions();
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.seances30()).isZero();
        assertThat(overview.seancesTotal()).isZero();
        assertThat(overview.tonnageSemaine()).isZero();
        assertThat(overview.streakSemaines()).isZero();
        assertThat(overview.dureeMoyenneMin()).isNull();
    }

    @Test
    void getOverview_sessionOlderThanThirtyDays_countedInTotalButNotInSeances30() {
        LocalDateTime old = LocalDateTime.now(clock).minusDays(45);
        givenSessions(seance(old, old.plusHours(1)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.seances30()).isZero();
        assertThat(overview.seancesTotal()).isEqualTo(1);
    }

    @Test
    void getOverview_sessionWithinThirtyDays_countedInSeances30() {
        LocalDateTime recent = LocalDateTime.now(clock).minusDays(3);
        givenSessions(seance(recent, recent.plusHours(1)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.seances30()).isEqualTo(1);
    }

    @Test
    void getOverview_sessionWithoutStartTime_excludedFromSeances30() {
        givenSessions(seance(null, null, exercice("Squat", false, null, serie(100, 5))));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.seances30()).isZero();
        assertThat(overview.seancesTotal()).isEqualTo(1);
        assertThat(overview.tonnageSemaine()).isZero();
    }

    @Test
    void getOverview_currentWeekSession_tonnageCountsPoidsTimesReps() {
        LocalDateTime start = mondayOfCurrentWeek().atTime(10, 0);
        givenSessions(seance(start, start.plusHours(1), exercice("Squat", false, null, serie(100, 5))));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.tonnageSemaine()).isEqualTo(500.0);
    }

    @Test
    void getOverview_degressifs_addedToTonnage() {
        LocalDateTime start = mondayOfCurrentWeek().atTime(10, 0);
        Degressif degressif = Degressif.builder().poids(50).nombreReps(4).build();
        givenSessions(seance(start, start.plusHours(1),
                exercice("Squat", false, null, serie(100, 5, degressif))));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.tonnageSemaine()).isEqualTo(700.0);
    }

    @Test
    void getOverview_twoDumbbells_countsBoth() {
        LocalDateTime start = mondayOfCurrentWeek().atTime(10, 0);
        Exercice curl = exercice("Curl", false, TypeEquipement.HALTERES, serie(20, 10));
        curl.setCharges(2);
        givenSessions(seance(start, start.plusHours(1), curl));
        givenEmptySummary();

        assertThat(statsService.getOverview(USERNAME).tonnageSemaine()).isEqualTo(400.0);
    }

    @Test
    void getExerciseProgress_notationChanged_keepsTheSameCurve() {
        LocalDateTime jour = mondayOfCurrentWeek().atTime(10, 0);
        Exercice auTotal = exercice("Développé", false, null, serie(60, 1));
        Exercice parHaltere = exercice("Développé", false, null, serie(30, 1));
        parHaltere.setCharges(2);
        givenSessions(seance(jour, jour.plusHours(1), parHaltere),
                seance(jour.minusWeeks(1), jour.minusWeeks(1).plusHours(1), auTotal));

        assertThat(statsService.getExerciseProgress(USERNAME, "Développé"))
                .extracting(ExerciseProgressPointDto::chargeMax)
                .containsExactly(30.0, 30.0);
    }

    @Test
    void getExerciseProgress_machine_saysWhichGymEachLoadComesFrom() {
        LocalDateTime jour = mondayOfCurrentWeek().atTime(10, 0);
        Exercice presse = exercice("Presse", false, TypeEquipement.MACHINE, serie(120, 8));
        presse.getDefinition().setId(1L);
        Exercice squat = exercice("Squat", false, TypeEquipement.BARRE, serie(90, 5));
        squat.getDefinition().setId(2L);
        Seance auBureau = seance(jour, jour.plusHours(1), presse, squat);
        auBureau.setSalleId(7L);
        givenSessions(auBureau);

        assertThat(statsService.getExerciseProgress(USERNAME, "Presse"))
                .extracting(ExerciseProgressPointDto::salleId).containsExactly(7L);
        assertThat(statsService.getExerciseProgress(USERNAME, "Squat"))
                .extracting(ExerciseProgressPointDto::salleId).containsOnlyNulls();
    }

    @Test
    void getOverview_sessionInPreviousWeek_excludedFromWeeklyTonnage() {
        LocalDateTime lastWeek = mondayOfCurrentWeek().minusWeeks(1).atTime(10, 0);
        givenSessions(seance(lastWeek, lastWeek.plusHours(1),
                exercice("Squat", false, null, serie(100, 5))));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.tonnageSemaine()).isZero();
    }

    @Test
    void getOverview_consecutiveWeeks_streakCountsThem() {
        LocalDate monday = mondayOfCurrentWeek();
        givenSessions(
                seance(monday.atTime(10, 0), monday.atTime(11, 0)),
                seance(monday.minusWeeks(1).atTime(10, 0), monday.minusWeeks(1).atTime(11, 0)),
                seance(monday.minusWeeks(2).atTime(10, 0), monday.minusWeeks(2).atTime(11, 0)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.streakSemaines()).isEqualTo(3);
    }

    @Test
    void getOverview_gapInWeeks_streakStopsAtTheGap() {
        LocalDate monday = mondayOfCurrentWeek();
        givenSessions(
                seance(monday.atTime(10, 0), monday.atTime(11, 0)),
                seance(monday.minusWeeks(3).atTime(10, 0), monday.minusWeeks(3).atTime(11, 0)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.streakSemaines()).isEqualTo(1);
    }

    @Test
    void getOverview_noSessionThisWeekYet_streakStillCountsPastWeeks() {
        LocalDate lastWeek = mondayOfCurrentWeek().minusWeeks(1);
        givenSessions(
                seance(lastWeek.atTime(10, 0), lastWeek.atTime(11, 0)),
                seance(lastWeek.minusWeeks(1).atTime(10, 0), lastWeek.minusWeeks(1).atTime(11, 0)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.streakSemaines()).isEqualTo(2);
    }

    @Test
    void getOverview_twoWeeksWithoutSession_streakIsZero() {
        LocalDate twoWeeksAgo = mondayOfCurrentWeek().minusWeeks(2);
        givenSessions(seance(twoWeeksAgo.atTime(10, 0), twoWeeksAgo.atTime(11, 0)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.streakSemaines()).isZero();
    }

    @Test
    void getSemaine_noSessions_returnsSevenEmptyDaysFromMonday() {
        givenSessions();

        SemaineDto semaine = statsService.getSemaine(USERNAME);

        assertThat(semaine.jours()).hasSize(7);
        assertThat(semaine.jours().getFirst().date()).isEqualTo(mondayOfCurrentWeek());
        assertThat(semaine.jours()).allSatisfy(jour -> assertThat(jour.seances()).isEmpty());
        assertThat(semaine.nbSeances()).isZero();
        assertThat(semaine.tonnage()).isZero();
    }

    @Test
    void getSemaine_twoSessionsTheSameDay_areGroupedOnThatDay() {
        LocalDate monday = mondayOfCurrentWeek();
        Seance matin = seance(monday.atTime(7, 30), monday.atTime(8, 15),
                exercice("Squat", false, null, serie(100, 5), serie(100, 5)));
        Seance soir = seance(monday.atTime(18, 0), monday.atTime(19, 0),
                exercice("Rowing", false, null, serie(60, 10)));
        soir.setId(2L);
        givenSessions(soir, matin);
        when(dureeCompteeService.parSeance(USERNAME, List.of(soir, matin)))
                .thenReturn(Map.of(1L, new DureeSeanceDto(45, false), 2L, new DureeSeanceDto(60, true)));

        SemaineDto semaine = statsService.getSemaine(USERNAME);

        assertThat(semaine.nbSeances()).isEqualTo(2);
        assertThat(semaine.tonnage()).isEqualTo(1600.0);
        assertThat(semaine.jours().getFirst().tonnage()).isEqualTo(1600.0);
        assertThat(semaine.jours().getFirst().seances())
                .extracting(SeanceDuJourDto::tonnage, SeanceDuJourDto::nbSeries, SeanceDuJourDto::dureeMin)
                .containsExactly(tuple(1000.0, 2, 45), tuple(600.0, 1, 60));
    }

    @Test
    void getSemaine_sessionWithoutExerciseOrFromAnotherWeek_isIgnored() {
        LocalDate monday = mondayOfCurrentWeek();
        givenSessions(
                seance(monday.atTime(10, 0), null),
                seance(monday.minusDays(1).atTime(10, 0), monday.minusDays(1).atTime(11, 0),
                        exercice("Squat", false, null, serie(100, 5))));

        assertThat(statsService.getSemaine(USERNAME).nbSeances()).isZero();
    }

    @Test
    void getSemaine_sessionOfLastWeek_isReturnedSeparately() {
        LocalDate lastWednesday = mondayOfCurrentWeek().minusDays(5);
        givenSessions(seance(lastWednesday.atTime(18, 0), lastWednesday.atTime(19, 0),
                exercice("Squat", false, null, serie(100, 5))));

        SemaineDto semaine = statsService.getSemaine(USERNAME);

        assertThat(semaine.tonnage()).isZero();
        assertThat(semaine.semainePrecedente()).hasSize(7);
        assertThat(semaine.semainePrecedente().get(2).date()).isEqualTo(lastWednesday);
        assertThat(semaine.semainePrecedente().get(2).tonnage()).isEqualTo(500.0);
    }

    @Test
    void getSemaine_returnsTheTargetFrequencyOfTheAthlete() {
        Utilisateur athlete = new Utilisateur();
        athlete.setFrequenceVisee(4);
        givenSessions();
        when(utilisateurRepository.findByUsername(USERNAME)).thenReturn(Optional.of(athlete));

        assertThat(statsService.getSemaine(USERNAME).frequenceVisee()).isEqualTo(4);
    }

    @Test
    void getOverview_sessionsWithDuration_averagesThem() {
        LocalDateTime start = LocalDateTime.now(clock).minusDays(2);
        givenSessions(
                seance(start, start.plusMinutes(60)),
                seance(start, start.plusMinutes(90)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.dureeMoyenneMin()).isEqualTo(75.0);
    }

    @Test
    void getOverview_sessionWithoutEndTime_excludedFromAverageDuration() {
        LocalDateTime start = LocalDateTime.now(clock).minusDays(2);
        givenSessions(
                seance(start, start.plusMinutes(60)),
                seance(start, null));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.dureeMoyenneMin()).isEqualTo(60.0);
    }

    @Test
    void getOverview_endTimeBeforeStartTime_excludedFromAverageDuration() {
        LocalDateTime start = LocalDateTime.now(clock).minusDays(2);
        givenSessions(seance(start, start.minusMinutes(30)));
        givenEmptySummary();

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.dureeMoyenneMin()).isNull();
    }

    @Test
    void getOverview_forwardsPerformanceSummaryFields() {
        givenSessions();
        when(performanceService.getSummary(USERNAME)).thenReturn(PerformanceSummaryDto.builder()
                .poidsCorps(82.5)
                .overallTier("Or")
                .overallTierLevel(3)
                .overallTierCategorie("Intermédiaire")
                .build());

        StatsOverviewDto overview = statsService.getOverview(USERNAME);

        assertThat(overview.poidsCorps()).isEqualTo(82.5);
        assertThat(overview.tier()).isEqualTo("Or");
        assertThat(overview.tierLevel()).isEqualTo(3);
        assertThat(overview.tierCategorie()).isEqualTo("Intermédiaire");
    }

    @Test
    void getWeeklyVolume_returnsOnePointPerRequestedWeek() {
        givenSessions();

        List<WeeklyVolumePointDto> points = statsService.getWeeklyVolume(USERNAME, 8);

        assertThat(points).hasSize(8);
    }

    @Test
    void getWeeklyVolume_pointsAreOrderedOldestFirstEndingOnCurrentWeek() {
        givenSessions();

        List<WeeklyVolumePointDto> points = statsService.getWeeklyVolume(USERNAME, 4);

        assertThat(points.get(0).semaine()).isEqualTo(mondayOfCurrentWeek().minusWeeks(3));
        assertThat(points.get(3).semaine()).isEqualTo(mondayOfCurrentWeek());
    }

    @Test
    void getWeeklyVolume_fourWeeks_readsOnlyThoseFourWeeks() {
        givenSessions();

        statsService.getWeeklyVolume(USERNAME, 4);

        LocalDate monday = mondayOfCurrentWeek();
        verify(seanceRepository).findJournalEntre(USERNAME, monday.minusWeeks(3).atStartOfDay(),
                monday.plusWeeks(1).atStartOfDay());
        verify(seanceRepository, never()).findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(any());
    }

    @Test
    void getSemaine_longHistory_readsOnlyTwoWeeksOfSessions() {
        givenSessions();

        statsService.getSemaine(USERNAME);

        LocalDate monday = mondayOfCurrentWeek();
        verify(seanceRepository).findJournalEntre(USERNAME, monday.minusWeeks(1).atStartOfDay(),
                monday.plusWeeks(1).atStartOfDay());
        verify(seanceRepository, never()).findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(any());
    }

    @Test
    void getWeeklyVolume_zeroWeeks_isClampedToOne() {
        givenSessions();

        assertThat(statsService.getWeeklyVolume(USERNAME, 0)).hasSize(1);
    }

    @Test
    void getWeeklyVolume_negativeWeeks_isClampedToOne() {
        givenSessions();

        assertThat(statsService.getWeeklyVolume(USERNAME, -5)).hasSize(1);
    }

    @Test
    void getWeeklyVolume_moreThanFiftyTwoWeeks_isClampedToFiftyTwo() {
        givenSessions();

        assertThat(statsService.getWeeklyVolume(USERNAME, 200)).hasSize(52);
    }

    @Test
    void getWeeklyVolume_currentWeekSession_aggregatesTonnageSeancesAndSeries() {
        LocalDateTime start = mondayOfCurrentWeek().atTime(10, 0);
        givenSessions(seance(start, start.plusMinutes(60),
                exercice("Squat", false, null, serie(100, 5), serie(100, 5))));

        List<WeeklyVolumePointDto> points = statsService.getWeeklyVolume(USERNAME, 1);

        assertThat(points).hasSize(1);
        assertThat(points.get(0).tonnage()).isEqualTo(1000.0);
        assertThat(points.get(0).nbSeances()).isEqualTo(1);
        assertThat(points.get(0).nbSeries()).isEqualTo(2);
        assertThat(points.get(0).dureeMoyenneMin()).isEqualTo(60.0);
    }

    @Test
    void getWeeklyVolume_weekWithoutSession_hasZeroedPointAndNullDuration() {
        givenSessions();

        WeeklyVolumePointDto point = statsService.getWeeklyVolume(USERNAME, 1).get(0);

        assertThat(point.tonnage()).isZero();
        assertThat(point.nbSeances()).isZero();
        assertThat(point.nbSeries()).isZero();
        assertThat(point.dureeMoyenneMin()).isNull();
    }

    private static Exercice exerciceDefini(String nom, Long definitionId, Serie... series) {
        return Exercice.builder().nom(nom).definition(ExerciceDefinition.builder().id(definitionId).build())
                .series(List.of(series)).build();
    }

    @Test
    void getExerciseList_memeFicheSousDeuxNoms_neFormeQuUnExercice() {
        // Given
        LocalDateTime hier = LocalDateTime.now(clock).minusDays(1);
        LocalDateTime avant = LocalDateTime.now(clock).minusDays(8);
        givenSessions(seance(hier, hier.plusHours(1), exerciceDefini("Squat à la barre", 7L, serie(100, 5))),
                seance(avant, avant.plusHours(1), exerciceDefini("Squat barre", 7L, serie(95, 5))));

        // When
        List<ExerciseListItemDto> items = statsService.getExerciseList(USERNAME);

        // Then
        assertThat(items).extracting(ExerciseListItemDto::nom).containsExactly("Squat à la barre");
    }

    @Test
    void getExerciseProgress_memeFicheSousDeuxNoms_traceUneSeuleCourbe() {
        // Given
        LocalDateTime hier = LocalDateTime.now(clock).minusDays(1);
        LocalDateTime avant = LocalDateTime.now(clock).minusDays(8);
        givenSessions(seance(hier, hier.plusHours(1), exerciceDefini("Squat à la barre", 7L, serie(100, 5))),
                seance(avant, avant.plusHours(1), exerciceDefini("Squat barre", 7L, serie(95, 5))));

        // When
        List<ExerciseProgressPointDto> points = statsService.getExerciseProgress(USERNAME, "squat à la barre");

        // Then
        assertThat(points).extracting(ExerciseProgressPointDto::chargeMax).containsExactly(95.0, 100.0);
    }

    @Test
    void getExerciseList_noSessions_returnsEmptyList() {
        givenSessions();

        assertThat(statsService.getExerciseList(USERNAME)).isEmpty();
    }

    @Test
    void getExerciseList_sameExerciseInTwoSessions_isReturnedOnce() {
        LocalDateTime start = LocalDateTime.now(clock).minusDays(2);
        Seance first = seance(start, start.plusHours(1), exercice("Squat", false, null, serie(100, 5)));
        Seance second = seance(start.minusDays(7), start.minusDays(7).plusHours(1),
                exercice("Squat", false, null, serie(100, 5)));
        second.setId(2L);
        givenSessions(first, second);

        List<ExerciseListItemDto> items = statsService.getExerciseList(USERNAME);

        assertThat(items).hasSize(1);
        assertThat(items.get(0).nom()).isEqualTo("Squat");
    }

    @Test
    void getBodyweight_withWeighIns_returnsThem() {
        LocalDate jour = LocalDate.now(clock);
        when(peseeService.entre(eq(USERNAME), any(), any())).thenReturn(List.of(new PeseeDto(jour, 82.4)));

        BodyweightStatsDto stats = statsService.getBodyweight(USERNAME, 30);

        assertThat(stats.linked()).isTrue();
        assertThat(stats.points()).singleElement().satisfies(p -> assertThat(p.date()).isEqualTo(jour));
    }

    @Test
    void getNutrition_emptyDays_areLeftOutOfTheAverage() {
        LocalDate jour = LocalDate.now(clock);
        MacrosDto cible = new MacrosDto(2500, 160, 300, 70);
        when(journalAlimentaire.bilans(eq(USERNAME), any(), any())).thenReturn(List.of(
                new BilanDuJourDto(jour.minusDays(1), null, cible),
                new BilanDuJourDto(jour, new MacrosDto(2000, 150, 200, 60), cible)));

        NutritionStatsDto stats = statsService.getNutrition(USERNAME, 30);

        assertThat(stats.jours()).hasSize(1);
        assertThat(stats.moyKcal()).isEqualTo(2000);
    }

    @Test
    void getNutrition_todayStillRunning_isLeftOutOfTheAverage() {
        LocalDate jour = LocalDate.now(clock);
        MacrosDto cible = new MacrosDto(2500, 160, 300, 70);
        when(journalAlimentaire.bilans(eq(USERNAME), any(), any())).thenReturn(List.of(
                new BilanDuJourDto(jour.minusDays(1), new MacrosDto(2400, 150, 200, 60), cible),
                new BilanDuJourDto(jour, new MacrosDto(300, 20, 30, 10), cible)));

        NutritionStatsDto stats = statsService.getNutrition(USERNAME, 30);

        assertThat(stats.jours()).hasSize(2);
        assertThat(stats.moyKcal()).isEqualTo(2400);
    }

    @Test
    void getMuscleStats_muscleWorkedAsSecondary_isNotNeglected() {
        ExerciceDefinition definition = ExerciceDefinition.builder()
                .musclePrincipal(MuscleGroup.PECTORAUX)
                .musclesSecondaires(List.of(MuscleGroup.TRICEPS))
                .build();
        Exercice developpe = Exercice.builder().nom("Développé").definition(definition)
                .series(List.of(serie(80, 8))).build();
        LocalDateTime hier = LocalDateTime.now(clock).minusDays(1);
        givenSessions(seance(hier, hier.plusHours(1), developpe));

        List<String> negliges = statsService.getMuscleStats(USERNAME, 30).negliges();

        assertThat(negliges).contains("DOS").doesNotContain("PECTORAUX", "TRICEPS");
    }

    @Test
    void getOverview_sessionLeftOpenAllNight_isLeftOutOfTheAverageDuration() {
        givenEmptySummary();
        LocalDateTime debut = LocalDateTime.now(clock).minusDays(3);
        givenSessions(seance(debut, debut.plusMinutes(60)), seance(debut, debut.plusHours(11)));

        assertThat(statsService.getOverview(USERNAME).dureeMoyenneMin()).isEqualTo(60);
    }

    @Test
    void getNutrition_daysWithoutData_averagesStayNull() {
        when(journalAlimentaire.bilans(eq(USERNAME), any(), any())).thenReturn(List.of());

        assertThat(statsService.getNutrition(USERNAME, 30).moyKcal()).isNull();
    }

    @Test
    void getBodyComposition_unknownUser_returnsEmpty() {
        BodyCompositionStatsDto stats = statsService.getBodyComposition(USERNAME, 90);

        assertThat(stats.hasData()).isFalse();
        assertThat(stats.points()).isEmpty();
    }

    @Test
    void getBodyComposition_noRecords_returnsEmpty() {
        Utilisateur user = new Utilisateur();
        when(utilisateurRepository.findByUsername(USERNAME)).thenReturn(Optional.of(user));
        when(bodyCompositionRepo.findByUtilisateurAndMesureLeAfterOrderByMesureLeAsc(eq(user), any()))
                .thenReturn(List.of());

        assertThat(statsService.getBodyComposition(USERNAME, 90).hasData()).isFalse();
    }
}
