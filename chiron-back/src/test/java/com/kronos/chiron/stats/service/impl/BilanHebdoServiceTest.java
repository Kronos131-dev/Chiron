package com.kronos.chiron.stats.service.impl;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.journalier.dto.EtatDuJourDto;
import com.kronos.chiron.journalier.service.RecoveryService;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.sante.model.SanteSommeil;
import com.kronos.chiron.sante.persistence.SanteJourRepository;
import com.kronos.chiron.sante.persistence.SanteSommeilRepository;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.persistence.MeilleureSerie;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.persistence.DureeFaite;
import com.kronos.chiron.seance.service.impl.DureeCompteeServiceImpl;
import com.kronos.chiron.stats.dto.BilanHebdoDto;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Record;
import com.kronos.chiron.stats.dto.ComparaisonHebdoDto;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.Clock;
import java.time.LocalDate;
import java.time.ZoneOffset;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;
import static org.mockito.Mockito.withSettings;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class BilanHebdoServiceTest {

    private static final LocalDate LUNDI = LocalDate.of(2026, 12, 14);
    private static final LocalDate JEUDI_SUIVANT = LocalDate.of(2026, 12, 24);
    private static final ExerciceDefinition SQUAT = ExerciceDefinition.builder().id(3L).nomFr("Squat")
            .musclePrincipal(MuscleGroup.QUADRICEPS).musclesSecondaires(List.of(MuscleGroup.FESSIERS)).build();
    private static final ExerciceDefinition PRESSE = ExerciceDefinition.builder().id(4L).nomFr("Presse")
            .typeEquipement(TypeEquipement.MACHINE).musclePrincipal(MuscleGroup.QUADRICEPS)
            .musclesSecondaires(List.of()).build();
    private static final Long BASIC = 1L;
    private static final Long BUREAU = 2L;

    @Mock
    private SeanceRepository seances;
    @Mock
    private ExerciceRepository passages;
    @Mock
    private JournalAlimentaireService journal;
    @Mock
    private PeseeService pesees;
    @Mock
    private RecoveryService ressentis;
    @Mock
    private SanteJourRepository mesures;
    @Mock
    private SanteSommeilRepository nuits;

    private final Utilisateur athlete = Utilisateur.builder().id(7L).username("athlete").build();
    private BilanHebdoServiceImpl bilans;

    @BeforeEach
    void setUp() {
        bilans = new BilanHebdoServiceImpl(seances, passages, journal, pesees, ressentis, mesures, nuits,
                new DureeCompteeServiceImpl(seances),
                Clock.fixed(JEUDI_SUIVANT.atTime(12, 0).toInstant(ZoneOffset.UTC), ZoneOffset.UTC));
    }

    @Test
    void semaines_twoWeeks_areFilledEachWithItsOwnDays() {
        faites(seance(JEUDI_SUIVANT, squat(8, 90)), seance(LUNDI.plusDays(6), squat(8, 80), squat(8, 80)));
        when(pesees.entre("athlete", LUNDI, JEUDI_SUIVANT)).thenReturn(
                List.of(new PeseeDto(LUNDI, 80.0), new PeseeDto(LUNDI.plusDays(6), 81.0)));

        List<BilanHebdoDto> semaines = deuxSemaines();

        assertThat(semaines).extracting(BilanHebdoDto::lundi).containsExactly(LUNDI, LUNDI.plusWeeks(1));
        assertThat(semaines).extracting(BilanHebdoDto::dernierJour).containsExactly(LUNDI.plusDays(6), JEUDI_SUIVANT);
        assertThat(semaines).extracting(s -> s.entrainement().series()).containsExactly(2, 1);
        assertThat(semaines.getFirst().entrainement().seriesParMuscle())
                .containsEntry(MuscleGroup.QUADRICEPS, 2.0).containsEntry(MuscleGroup.FESSIERS, 1.0);
        assertThat(semaines).extracting(BilanHebdoDto::poidsKg).containsExactly(80.5, null);
    }

    @Test
    void semaines_firstTimeOnAnExercise_isNoRecordButTheNextStepIs() {
        faites(seance(JEUDI_SUIVANT, squat(8, 90)), seance(LUNDI, squat(8, 80)));

        List<BilanHebdoDto> semaines = deuxSemaines();

        assertThat(semaines.getFirst().entrainement().records()).isEmpty();
        assertThat(semaines.getLast().entrainement().records()).containsExactly(new Record("Squat", 8, 90));
    }

    @Test
    void semaines_betterLiftBeforeThePeriod_keepsItsRecord() {
        faites(seance(JEUDI_SUIVANT, squat(8, 90)), seance(LUNDI, squat(8, 80)));
        MeilleureSerie ancienne = mock(MeilleureSerie.class);
        when(ancienne.getDefinitionId()).thenReturn(3L);
        when(ancienne.getCharges()).thenReturn(1);
        when(ancienne.getReps()).thenReturn(5);
        when(ancienne.getPoids()).thenReturn(120.0);
        when(passages.findMeilleuresSeries("athlete", Set.of(3L), LUNDI.atStartOfDay()))
                .thenReturn(List.of(ancienne));

        assertThat(deuxSemaines()).allSatisfy(s -> assertThat(s.entrainement().records()).isEmpty());
    }

    @Test
    void semaines_machineInAnotherGym_isJudgedAgainstThatGymAlone() {
        faites(dans(BUREAU, seance(JEUDI_SUIVANT, presse(130))), dans(BUREAU, seance(LUNDI.plusWeeks(1), presse(120))),
                dans(BASIC, seance(LUNDI, presse(180))));

        List<BilanHebdoDto> semaines = deuxSemaines();

        assertThat(semaines.getFirst().entrainement().records()).isEmpty();
        assertThat(semaines.getLast().entrainement().records()).containsExactly(new Record("Presse", 8, 130));
    }

    @Test
    void semaines_heavierElsewhereBeforeThePeriod_doesNotHideTheRecordHere() {
        faites(dans(BUREAU, seance(LUNDI, presse(130), squat(8, 90))));
        MeilleureSerie presseChezBasic = ancienne(4L, BASIC, 180);
        MeilleureSerie presseAuBureau = ancienne(4L, BUREAU, 120);
        MeilleureSerie squatChezBasic = ancienne(3L, BASIC, 100);
        when(passages.findMeilleuresSeries("athlete", Set.of(3L, 4L), LUNDI.atStartOfDay()))
                .thenReturn(List.of(presseChezBasic, presseAuBureau, squatChezBasic));

        assertThat(deuxSemaines().getFirst().entrainement().records()).containsExactly(new Record("Presse", 8, 130));
    }

    @Test
    void semaines_today_doesNotPullTheAverageDown() {
        faites();
        when(journal.bilans("athlete", LUNDI, JEUDI_SUIVANT.minusDays(1))).thenReturn(List.of(
                new BilanDuJourDto(LUNDI.plusWeeks(1), new MacrosDto(2400, 150, 250, 80),
                        new MacrosDto(2600, 160, 280, 85)),
                new BilanDuJourDto(LUNDI.plusWeeks(1).plusDays(1), new MacrosDto(2600, 170, 270, 80), null),
                new BilanDuJourDto(LUNDI.plusWeeks(1).plusDays(2), null, new MacrosDto(2600, 160, 280, 85))));

        BilanHebdoDto.Nutrition nutrition = deuxSemaines().getLast().nutrition();

        assertThat(nutrition).isEqualTo(new BilanHebdoDto.Nutrition(2, 2500.0, 160.0, 2600.0, 160.0));
    }

    @Test
    void semaines_watchAndDiary_countEachNightOnceAndIgnoreNaps() {
        faites();
        when(ressentis.entre(athlete, LUNDI, JEUDI_SUIVANT)).thenReturn(List.of(
                new EtatDuJourDto(LUNDI, 6.0, 4, null, null, 2, null),
                new EtatDuJourDto(LUNDI.plusDays(1), 8.0, 2, null, null, null, null)));
        when(nuits.findByUtilisateurAndDateBetweenOrderByDebutAsc(athlete, LUNDI, JEUDI_SUIVANT)).thenReturn(List.of(
                SanteSommeil.builder().date(LUNDI).minutesEndormi(420).build(),
                SanteSommeil.builder().date(LUNDI).sieste(true).minutesEndormi(600).build()));

        BilanHebdoDto.Forme forme = deuxSemaines().getFirst().forme();

        assertThat(forme.sommeilHeures()).isCloseTo(7.5, within(0.01));
        assertThat(forme.fatigue()).isEqualTo(3);
        assertThat(forme.energie()).isEqualTo(2);
        assertThat(deuxSemaines().getLast().estVide()).isTrue();
    }

    @Test
    void comparer_withoutAWeek_takesTheLastFinishedOne() {
        faites(seance(LUNDI, squat(8, 80)));

        ComparaisonHebdoDto comparaison = bilans.comparer(athlete, null);

        assertThat(comparaison.semaine().lundi()).isEqualTo(LUNDI);
        assertThat(comparaison.semaine().entrainement().seances()).isEqualTo(1);
        assertThat(comparaison.precedente().lundi()).isEqualTo(LUNDI.minusWeeks(1));
    }

    @Test
    void comparer_unfinishedWeek_fallsBackAndAnyDayFindsItsWeek() {
        faites();

        assertThat(bilans.comparer(athlete, JEUDI_SUIVANT).semaine().lundi()).isEqualTo(LUNDI);
        assertThat(bilans.comparer(athlete, LUNDI.minusDays(3)).semaine().lundi()).isEqualTo(LUNDI.minusWeeks(1));
    }

    @Test
    void semaines_sessionLeftOpen_countsForTheUsualDuration() {
        Seance oubliee = seance(LUNDI, squat(8, 80));
        oubliee.setId(1L);
        oubliee.setEndTime(LUNDI.plusDays(1).atTime(8, 0));
        Seance normale = seance(LUNDI.plusDays(2), squat(8, 80));
        normale.setId(2L);
        DureeFaite habituelle = mock(DureeFaite.class);
        when(habituelle.getDebut()).thenReturn(LUNDI.atTime(18, 0));
        when(habituelle.getFin()).thenReturn(LUNDI.atTime(19, 20));
        when(habituelle.getExercicesDeMusculation()).thenReturn(1L);
        when(seances.findDurees("athlete")).thenReturn(List.of(habituelle));
        faites(normale, oubliee);

        assertThat(deuxSemaines().getFirst().entrainement().minutes()).isEqualTo(60 + 80);
    }

    private List<BilanHebdoDto> deuxSemaines() {
        return bilans.semaines(athlete, JEUDI_SUIVANT, 2);
    }

    private void faites(Seance... duPlusRecent) {
        when(seances.findFaitesEntre(eq("athlete"), any(), any())).thenReturn(List.of(duPlusRecent));
    }

    private static Seance seance(LocalDate jour, Exercice... exercices) {
        return Seance.builder().startTime(jour.atTime(18, 0)).endTime(jour.atTime(19, 0))
                .exercices(List.of(exercices)).build();
    }

    private static Seance dans(Long salle, Seance seance) {
        seance.setSalleId(salle);
        return seance;
    }

    private static MeilleureSerie ancienne(Long definition, Long salle, double poids) {
        MeilleureSerie serie = mock(MeilleureSerie.class, withSettings().strictness(Strictness.LENIENT));
        when(serie.getDefinitionId()).thenReturn(definition);
        when(serie.getSalleId()).thenReturn(salle);
        when(serie.getCharges()).thenReturn(1);
        when(serie.getReps()).thenReturn(8);
        when(serie.getPoids()).thenReturn(poids);
        return serie;
    }

    private static Exercice presse(double poids) {
        return Exercice.builder().nom("Presse").definition(PRESSE)
                .series(List.of(Serie.builder().nombreReps(8).poids(poids).build())).build();
    }

    private static Exercice squat(int reps, double poids) {
        return Exercice.builder().nom("Squat").definition(SQUAT)
                .series(List.of(Serie.builder().nombreReps(reps).poids(poids).build())).build();
    }
}
