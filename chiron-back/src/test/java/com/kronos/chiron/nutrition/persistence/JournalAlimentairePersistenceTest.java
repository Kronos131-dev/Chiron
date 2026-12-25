package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.LigneRequest;
import com.kronos.chiron.nutrition.dto.ModificationConsommationRequest;
import com.kronos.chiron.nutrition.dto.NoterPrevusRequest;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.dto.RecetteDto;
import com.kronos.chiron.nutrition.dto.RecetteRequest;
import com.kronos.chiron.nutrition.dto.RepasPrevuDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuRequest;
import com.kronos.chiron.nutrition.client.OpenFoodFactsClient;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.AlimentOlympus;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Compte;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Ingredient;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Mesure;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Prevu;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Prise;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Quantite;
import com.kronos.chiron.nutrition.service.RechercheAliments;
import com.kronos.chiron.nutrition.service.impl.AlimentServiceImpl;
import com.kronos.chiron.nutrition.service.impl.ImportOlympusServiceImpl;
import com.kronos.chiron.nutrition.service.impl.JournalAlimentaireServiceImpl;
import com.kronos.chiron.nutrition.service.impl.ObjectifNutritionServiceImpl;
import com.kronos.chiron.nutrition.service.impl.PeseeServiceImpl;
import com.kronos.chiron.nutrition.service.impl.RecetteServiceImpl;
import com.kronos.chiron.nutrition.service.impl.SemaineTypeServiceImpl;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.context.annotation.Import;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.bean.override.mockito.MockitoBean;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.within;
import static org.mockito.Mockito.when;

@DataJpaTest
@ActiveProfiles("test")
@Import({JournalAlimentaireServiceImpl.class, AlimentServiceImpl.class, RecetteServiceImpl.class,
        SemaineTypeServiceImpl.class, ObjectifNutritionServiceImpl.class, PeseeServiceImpl.class,
        ImportOlympusServiceImpl.class, RechercheAliments.class})
class JournalAlimentairePersistenceTest {

    private static final LocalDate MERCREDI = LocalDate.of(2026, 6, 3);
    private static final LocalDate MARDI = MERCREDI.minusDays(1);
    private static final LocalDate LUNDI = MERCREDI.minusDays(2);

    @Autowired
    private TestEntityManager em;
    @Autowired
    private JournalAlimentaireServiceImpl journal;
    @Autowired
    private RecetteServiceImpl recettes;
    @Autowired
    private SemaineTypeServiceImpl semaine;
    @Autowired
    private RepasPrevuRepository repasPrevus;
    @Autowired
    private PeseeServiceImpl pesees;
    @Autowired
    private ImportOlympusServiceImpl importOlympus;
    @MockitoBean
    private Clock clock;
    @MockitoBean
    private OpenFoodFactsClient openFoodFacts;
    @MockitoBean
    private OlympusNutritionDao olympus;
    @MockitoBean
    private PasswordEncoder passwordEncoder;

    private Utilisateur athlete;
    private Aliment riz;
    private Aliment oeuf;

    @BeforeEach
    void setUp() {
        when(clock.instant()).thenReturn(Instant.parse("2026-06-03T10:00:00Z"));
        when(clock.getZone()).thenReturn(ZoneId.of("Europe/Paris"));
        athlete = em.persist(Utilisateur.builder().username("athlete").olympusUsername("ancien").build());
        em.persist(Utilisateur.builder().username("autre").build());
        riz = em.persist(aliment("Riz blanc, cru", 350, 7, 78, 1));
        oeuf = em.persist(aliment("Oeuf cru", 140, 12, 1, 10));
        em.flush();
    }

    @Test
    void ajouter_sameKeyTwice_countsTheMealOnce() {
        AjoutRepasRequest demande = lignes("abc", ligne(riz, 100));

        AjoutDto premier = journal.ajouter("athlete", demande);
        AjoutDto second = journal.ajouter("athlete", demande);

        assertThat(second.ajoutees()).isEqualTo(premier.ajoutees());
        assertThat(second.journee().total().kcal()).isEqualTo(350);
    }

    @Test
    void bilans_fibres_sumsWhatIsKnownAndIgnoresWhatIsNot() {
        riz.setFibres(3.0);
        journal.ajouter("athlete", lignes("f1", ligne(riz, 200), ligne(oeuf, 100)));

        assertThat(journal.bilans("athlete", MERCREDI, MERCREDI).getFirst().total().fibres()).isEqualTo(6);
    }

    @Test
    void ajouter_recipePortions_expandsIngredientsInOneLot() {
        RecetteDto recette = recettes.creer("athlete",
                new RecetteRequest("Riz sauté", 2.0, List.of(ligne(riz, 200), ligne(oeuf, 100))));

        JourneeDto jour = journal.ajouter("athlete", new AjoutRepasRequest("r1", MERCREDI, MomentRepas.DINER, null,
                recette.id(), 1.0, null)).journee();

        assertThat(jour.consommations()).hasSize(2).extracting(c -> c.lotNom()).containsOnly("Riz sauté");
        assertThat(jour.consommations()).extracting(c -> c.lot()).doesNotContainNull().hasSize(2);
        assertThat(jour.total().kcal()).isCloseTo(350 + 70, within(0.5));
    }

    @Test
    void journee_plannedMeal_isProposedUntilItIsEaten() {
        RepasPrevuDto prevu = semaine.ajouter("athlete", new RepasPrevuRequest(DayOfWeek.WEDNESDAY,
                MomentRepas.DEJEUNER, null, riz.getId(), 80.0, UniteMenagere.G, 80.0));

        assertThat(journal.journee("athlete", MERCREDI).total().kcal()).isZero();
        assertThat(journal.journee("athlete", MERCREDI).prevus()).hasSize(1);

        JourneeDto apres = journal.ajouter("athlete", new AjoutRepasRequest("p1", MERCREDI, MomentRepas.DEJEUNER, null,
                null, null, prevu.id())).journee();

        assertThat(apres.prevus()).isEmpty();
        assertThat(apres.total().kcal()).isEqualTo(280);
    }

    @Test
    void journee_pastDay_stillProposesWhatWasPlanned() {
        prevoir(DayOfWeek.MONDAY, MomentRepas.DEJEUNER, null, riz.getId(), 80.0);

        assertThat(journal.journee("athlete", LUNDI).prevus()).hasSize(1);
    }

    @Test
    void noterLesPrevus_someOfThePlannedMeals_countsOnlyThoseOnceEach() {
        RecetteDto recette = recettes.creer("athlete",
                new RecetteRequest("Riz sauté", 2.0, List.of(ligne(riz, 200), ligne(oeuf, 100))));
        Long dejeuner = prevoir(DayOfWeek.WEDNESDAY, MomentRepas.DEJEUNER, null, riz.getId(), 80.0);
        Long diner = prevoir(DayOfWeek.WEDNESDAY, MomentRepas.DINER, recette.id(), null, null);
        Long collation = prevoir(DayOfWeek.WEDNESDAY, MomentRepas.COLLATION, null, oeuf.getId(), 100.0);
        NoterPrevusRequest demande = new NoterPrevusRequest("reste", List.of(dejeuner, diner));

        AjoutDto premier = journal.noterLesPrevus("athlete", MERCREDI, demande);
        AjoutDto rejoue = journal.noterLesPrevus("athlete", MERCREDI, demande);

        assertThat(rejoue.ajoutees()).isEqualTo(premier.ajoutees()).hasSize(3);
        assertThat(rejoue.journee().total().kcal()).isCloseTo(280 + 350 + 70, within(0.5));
        assertThat(rejoue.journee().prevus()).extracting(RepasPrevuDto::id).containsExactly(collation);
        assertThat(rejoue.journee().consommations()).extracting(ConsommationDto::duPlanning).containsOnly(false);
    }

    @Test
    void noterLesPrevus_mealsAlreadyEatenOrOfAnotherDay_areRefused() {
        Long dejeuner = prevoir(DayOfWeek.WEDNESDAY, MomentRepas.DEJEUNER, null, riz.getId(), 80.0);
        Long jeudi = prevoir(DayOfWeek.THURSDAY, MomentRepas.DEJEUNER, null, riz.getId(), 80.0);
        journal.ajouter("athlete",
                new AjoutRepasRequest("p1", MERCREDI, MomentRepas.DEJEUNER, null, null, null, dejeuner));

        assertThatThrownBy(() -> journal.noterLesPrevus("athlete", MERCREDI,
                new NoterPrevusRequest("reste", List.of(dejeuner, jeudi)))).hasMessageContaining("déjà notés");
        assertThatThrownBy(() -> journal.noterLesPrevus("autre", MERCREDI,
                new NoterPrevusRequest("vol", List.of(dejeuner)))).hasMessageContaining("déjà notés");
        assertThat(journal.journee("athlete", MERCREDI).total().kcal()).isEqualTo(280);
    }

    @Test
    void reprendreLePlanning_severalMissedNights_fillsEveryEmptyDayOnce() {
        prevoirTousLesJours();
        dejaReprisJusquAu(LUNDI.minusDays(1));
        journal.ajouter("athlete", new AjoutRepasRequest("main", MARDI, MomentRepas.DINER, List.of(ligne(oeuf, 100)),
                null, null, null));

        assertThat(repasPrevus.athletesAReprendre(MERCREDI)).containsExactly("athlete");
        assertThat(journal.reprendreLePlanning("athlete", MERCREDI)).isEqualTo(2);

        assertThat(journal.journee("athlete", LUNDI).total().kcal()).isEqualTo(280);
        assertThat(journal.journee("athlete", LUNDI).prevus()).isEmpty();
        assertThat(journal.journee("athlete", MARDI).total().kcal()).isEqualTo(140);
        assertThat(journal.journee("athlete", MERCREDI).consommations()).extracting(ConsommationDto::duPlanning)
                .containsExactly(true);
        assertThat(repasPrevus.athletesAReprendre(MERCREDI)).isEmpty();
        assertThat(journal.reprendreLePlanning("athlete", MERCREDI)).isZero();
    }

    @Test
    void reprendreLePlanning_dayEmptiedOnPurpose_isNeverFilledAgain() {
        prevoirTousLesJours();
        dejaReprisJusquAu(MARDI);
        journal.reprendreLePlanning("athlete", MERCREDI);
        journal.supprimer("athlete", MERCREDI, journal.journee("athlete", MERCREDI).consommations().stream()
                .map(ConsommationDto::id).toList());

        journal.reprendreLePlanning("athlete", MERCREDI);
        journal.reprendreLePlanning("athlete", MERCREDI.plusDays(1));

        assertThat(journal.journee("athlete", MERCREDI).consommations()).isEmpty();
        assertThat(journal.journee("athlete", MERCREDI.plusDays(1)).consommations()).hasSize(1);
    }

    @Test
    void reprendreLePlanning_longSilence_goesBackAWeekAtMost() {
        prevoirTousLesJours();
        dejaReprisJusquAu(MERCREDI.minusDays(30));

        assertThat(journal.reprendreLePlanning("athlete", MERCREDI)).isEqualTo(7);

        assertThat(journal.journee("athlete", MERCREDI.minusDays(6)).consommations()).hasSize(1);
        assertThat(journal.journee("athlete", MERCREDI.minusDays(7)).consommations()).isEmpty();
    }

    @Test
    void reprendreLePlanning_accountNeverTakenOver_fillsTheLastFinishedDayOnly() {
        prevoirTousLesJours();
        dejaReprisJusquAu(null);

        assertThat(repasPrevus.athletesAReprendre(MARDI)).containsExactly("athlete");
        assertThat(journal.reprendreLePlanning("athlete", MARDI)).isEqualTo(1);

        assertThat(journal.journee("athlete", LUNDI).consommations()).isEmpty();
    }

    @Test
    void reprendreLePlanning_planningBornToday_leavesEarlierDaysAlone() {
        prevoirTousLesJours();

        assertThat(repasPrevus.athletesAReprendre(MARDI)).isEmpty();
        assertThat(journal.reprendreLePlanning("athlete", MARDI)).isZero();
        assertThat(journal.reprendreLePlanning("athlete", MERCREDI)).isEqualTo(1);
    }

    @Test
    void modifier_lineTakenFromThePlanning_becomesConfirmed() {
        prevoirTousLesJours();
        journal.reprendreLePlanning("athlete", MERCREDI);
        Long id = journal.journee("athlete", MERCREDI).consommations().getFirst().id();

        JourneeDto jour = journal.modifier("athlete", id,
                new ModificationConsommationRequest(MomentRepas.DINER, ligne(riz, 100)));

        assertThat(jour.consommations()).extracting(ConsommationDto::duPlanning).containsExactly(false);
    }

    @Test
    void supprimer_someoneElsesFood_leavesItInPlace() {
        AjoutDto ajout = journal.ajouter("athlete", lignes("x", ligne(riz, 100)));

        journal.supprimer("autre", MERCREDI, ajout.ajoutees());

        assertThat(journal.journee("athlete", MERCREDI).consommations()).hasSize(1);
    }

    @Test
    void ajouter_severalFoodsAtOnce_formOneMeal() {
        journal.ajouter("athlete", lignes("m1", ligne(riz, 100), ligne(oeuf, 100)));
        JourneeDto jour = journal.ajouter("athlete", lignes("m2", ligne(oeuf, 50))).journee();

        assertThat(jour.consommations().subList(0, 2)).extracting(c -> c.lot()).doesNotContainNull();
        assertThat(jour.consommations().get(0).lot()).isEqualTo(jour.consommations().get(1).lot());
        assertThat(jour.consommations().get(2).lot()).isNull();
    }

    @Test
    void ajouter_foodJoiningAMeal_sharesItsLot() {
        Long id = journal.ajouter("athlete", lignes("m1", ligne(riz, 100))).ajoutees().getFirst();
        AjoutRepasRequest huile = new AjoutRepasRequest("m2", MERCREDI, MomentRepas.DEJEUNER, List.of(ligne(oeuf, 50)),
                null, null, null, id);

        JourneeDto jour = journal.ajouter("athlete", huile).journee();

        assertThat(jour.consommations()).extracting(c -> c.lot()).doesNotContainNull().hasSize(2)
                .containsOnly(jour.consommations().getFirst().lot());
    }

    @Test
    void remplacer_plannedMeal_swapsTheLinesAndStaysEaten() {
        RepasPrevuDto prevu = semaine.ajouter("athlete", new RepasPrevuRequest(DayOfWeek.WEDNESDAY,
                MomentRepas.DEJEUNER, null, riz.getId(), 80.0, UniteMenagere.G, 80.0));
        AjoutDto mange = journal.ajouter("athlete",
                new AjoutRepasRequest("p1", MERCREDI, MomentRepas.DEJEUNER, null, null, null, prevu.id()));
        AjoutRepasRequest correction = lignes("c1", ligne(riz, 100), ligne(oeuf, 100));

        AjoutDto corrige = journal.remplacer("athlete", mange.ajoutees(), correction);
        AjoutDto rejoue = journal.remplacer("athlete", mange.ajoutees(), correction);

        assertThat(corrige.journee().total().kcal()).isEqualTo(490);
        assertThat(corrige.journee().prevus()).isEmpty();
        assertThat(rejoue.ajoutees()).isEqualTo(corrige.ajoutees());
        assertThat(rejoue.journee().consommations()).hasSize(2);
    }

    @Test
    void remplacer_mealRemovedMeanwhile_changesNothing() {
        AjoutDto mange = journal.ajouter("athlete", lignes("x", ligne(riz, 100)));
        journal.supprimer("athlete", MERCREDI, mange.ajoutees());

        assertThatThrownBy(() -> journal.remplacer("athlete", mange.ajoutees(), lignes("c1", ligne(oeuf, 100))))
                .hasMessageContaining("changé");
        assertThatThrownBy(() -> journal.remplacer("autre", mange.ajoutees(), lignes("c2", ligne(oeuf, 100))))
                .hasMessageContaining("changé");
        assertThat(journal.journee("athlete", MERCREDI).consommations()).isEmpty();
    }

    @Test
    void ajouter_someoneElsesPersonalFood_isRefused() {
        Aliment prive = aliment("Mon gâteau", 400, 5, 50, 20);
        prive.setSource(SourceAliment.PERSONNEL);
        prive.setProprietaire(em.getEntityManager()
                .createQuery("from Utilisateur where username = 'autre'", Utilisateur.class).getSingleResult());
        em.persistAndFlush(prive);

        assertThatThrownBy(() -> journal.ajouter("athlete", lignes("y", ligne(prive, 100))))
                .hasMessageContaining("aliment");
    }

    @Test
    void peser_olderWeighIn_doesNotReplaceTheCurrentWeight() {
        pesees.peser("athlete", new PeseeDto(MERCREDI, 80.0));
        pesees.peser("athlete", new PeseeDto(MERCREDI.minusDays(10), 85.0));

        assertThat(em.getEntityManager().createQuery("from Utilisateur where username = 'athlete'", Utilisateur.class)
                .getSingleResult().getPoidsCorps()).isEqualTo(80.0);
    }

    @Test
    void importer_twice_bringsEverythingOnceWithTheSameTotals() {
        AlimentOlympus rizOlympus = new AlimentOlympus(1, "Riz blanc, cru", "CIQUAL", null, 352, 7, 78, 1);
        AlimentOlympus platCuisine = new AlimentOlympus(2, "Lasagnes", "CIQUAL", null, 150, 8, 14, 7);
        when(olympus.compte("ancien")).thenReturn(Optional.of(new Compte(9, "hash", "MALE", LocalDate.of(1995, 5, 5),
                180, "GAIN_MUSCLE", "MODERATE", true, null, null, null, null)));
        when(olympus.mesures(9)).thenReturn(List.of(new Mesure(MERCREDI.minusDays(5), 79, 2700)));
        when(olympus.ingredients(9))
                .thenReturn(List.of(new Ingredient(4, "Bol", new Quantite(100, "g", 100.0), rizOlympus)));
        when(olympus.prevus(9)).thenReturn(List.of(new Prevu(6, "SPECIFIC_WEEKDAYS", "MONDAY,FRIDAY", null,
                LocalTime.of(12, 30), null, 4L, null)));
        when(olympus.prises(9)).thenReturn(List.of(
                new Prise(11, null, MERCREDI.minusDays(1), MERCREDI.minusDays(1).atTime(13, 0), null,
                        new Quantite(200, "g", 200.0), platCuisine),
                new Prise(12, 5L, MERCREDI.minusDays(1), MERCREDI.minusDays(1).atTime(20, 0), "Bol",
                        new Quantite(100, "g", 100.0), rizOlympus)));

        importOlympus.importer("athlete");
        em.flush();
        assertThat(importOlympus.importer("athlete").disponible()).isFalse();
        em.flush();

        JourneeDto jour = journal.journee("athlete", MERCREDI.minusDays(1));
        assertThat(jour.consommations()).hasSize(2);
        assertThat(jour.total().kcal()).isEqualTo(300 + 350);
        assertThat(jour.consommations()).filteredOn(c -> "Bol".equals(c.lotNom()))
                .singleElement().satisfies(c -> assertThat(c.aliment().id()).isEqualTo(riz.getId()));
        assertThat(recettes.lister("athlete")).hasSize(1);
        assertThat(semaine.lister("athlete")).hasSize(2);
        assertThat(pesees.entre("athlete", MERCREDI.minusDays(9), MERCREDI)).hasSize(1);
    }

    private Long prevoir(DayOfWeek jour, MomentRepas moment, Long recetteId, Long alimentId, Double grammes) {
        RepasPrevuDto prevu = semaine.ajouter("athlete", new RepasPrevuRequest(jour, moment, recetteId, alimentId,
                grammes, alimentId == null ? null : UniteMenagere.G, alimentId == null ? 1.0 : grammes));
        em.flush();
        return prevu.id();
    }

    private void prevoirTousLesJours() {
        for (DayOfWeek jour : DayOfWeek.values())
            prevoir(jour, MomentRepas.DEJEUNER, null, riz.getId(), 80.0);
    }

    private void dejaReprisJusquAu(LocalDate jour) {
        athlete.setPlanningReprisLe(jour);
        em.flush();
    }

    private static AjoutRepasRequest lignes(String cle, LigneRequest... lignes) {
        return new AjoutRepasRequest(cle, MERCREDI, MomentRepas.DEJEUNER, List.of(lignes), null, null, null);
    }

    private static LigneRequest ligne(Aliment aliment, double grammes) {
        return new LigneRequest(aliment.getId(), grammes, null, null);
    }

    private static Aliment aliment(String nom, double kcal, double proteines, double glucides, double lipides) {
        return Aliment.builder().nom(nom).source(SourceAliment.CIQUAL).codeExterne(nom).kcal(kcal)
                .proteines(proteines).glucides(glucides).lipides(lipides).build();
    }
}
