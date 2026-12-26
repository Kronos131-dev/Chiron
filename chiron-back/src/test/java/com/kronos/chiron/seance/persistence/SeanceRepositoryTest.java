package com.kronos.chiron.seance.persistence;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;

import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.data.domain.Limit;
import org.springframework.test.context.ActiveProfiles;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.tuple;

@DataJpaTest
@ActiveProfiles("test")
class SeanceRepositoryTest {

    @Autowired
    private TestEntityManager em;
    @Autowired
    private SeanceRepository seanceRepository;

    private Utilisateur user;

    @BeforeEach
    void setUp() {
        user = Utilisateur.builder()
                .username("testuser")
                .password("pass")
                .role(Role.USER)
                .isPublic(false)
                .build();
        em.persist(user);
        em.flush();
    }

    private Seance makeSeance(String titre, boolean historique, int weekNumber, LocalDateTime start,
            LocalDateTime end) {
        return makeSeance(titre, historique, weekNumber, start, end, 0);
    }

    private Seance makeSeance(String titre, boolean historique, int weekNumber, LocalDateTime start, LocalDateTime end,
            int displayOrder) {
        Seance s = new Seance();
        s.setTitre(titre);
        s.setHistorique(historique);
        s.setWeekNumber(weekNumber);
        s.setStartTime(start);
        s.setEndTime(end);
        s.setDisplayOrder(displayOrder);
        s.setUtilisateur(user);
        em.persist(s);
        em.flush();
        return s;
    }

    @Test
    void findByUtilisateurIdAndWeekNumber_returnsCorrectSessions() {
        makeSeance("Week5Session", true, 5, LocalDateTime.now(), LocalDateTime.now());
        makeSeance("Week6Session", true, 6, LocalDateTime.now(), LocalDateTime.now());

        List<Seance> results = seanceRepository
                .findByUtilisateurIdAndWeekNumberOrderByStartTimeDesc(user.getId(), 5);

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getTitre()).isEqualTo("Week5Session");
    }

    @Test
    void findFirstByUtilisateurIdAndEndTimeIsNull_returnsActiveSession() {
        makeSeance("Finished", true, 1, LocalDateTime.now().minusHours(2), LocalDateTime.now().minusHours(1));
        makeSeance("Active", true, 1, LocalDateTime.now().minusMinutes(30), null);

        Optional<Seance> result = seanceRepository
                .findEnCours(user.getId());

        assertThat(result).isPresent();
        assertThat(result.get().getTitre()).isEqualTo("Active");
    }

    @Test
    void findFirstByUtilisateurIdAndEndTimeIsNull_noActiveSession_returnsEmpty() {
        makeSeance("Closed", true, 1, LocalDateTime.now().minusHours(1), LocalDateTime.now());

        Optional<Seance> result = seanceRepository
                .findEnCours(user.getId());

        assertThat(result).isEmpty();
    }

    @Test
    void findDurees_finishedSessions_tellStrengthFromCardio() {
        LocalDateTime debut = LocalDateTime.of(2026, 12, 21, 18, 0);
        ajouterExercice(makeSeance("Course", true, 1, debut, debut.plusHours(1)), CardioType.COURSE);
        Seance mixte = makeSeance("Mixte", true, 1, debut, debut.plusHours(2));
        ajouterExercice(mixte, CardioType.COURSE);
        ajouterExercice(mixte, null);
        mixte.addExercice(Exercice.builder().nom("Sans fiche").build());
        ajouterExercice(makeSeance("En cours", true, 1, debut, null), null);
        ajouterExercice(makeSeance("Modèle", false, 1, debut, debut.plusHours(3)), null);
        makeSeance("Vide", true, 1, debut, debut.plusHours(4));
        em.flush();
        em.clear();

        assertThat(seanceRepository.findDurees("testuser"))
                .extracting(DureeFaite::getDebut, DureeFaite::getFin, DureeFaite::getExercicesDeMusculation)
                .containsExactlyInAnyOrder(tuple(debut, debut.plusHours(1), 0L), tuple(debut, debut.plusHours(2), 2L));
    }

    private void ajouterExercice(Seance seance, CardioType cardio) {
        ExerciceDefinition fiche = em.persist(ExerciceDefinition.builder().nomFr("Fiche").nomEn("Fiche")
                .musclePrincipal(MuscleGroup.CARDIO).cardioType(cardio).build());
        seance.addExercice(Exercice.builder().nom("Fiche").definition(fiche).build());
    }

    @Test
    void findJournalEntre_unMois_ignoreLesMoisVoisinsEtLesProgrammes() {
        LocalDateTime premier = LocalDateTime.of(2026, 11, 1, 0, 0);
        makeSeance("Octobre", true, 44, premier.minusMinutes(1), null);
        makeSeance("Premier", true, 44, premier, null);
        makeSeance("Dernier", true, 48, LocalDateTime.of(2026, 11, 30, 23, 59), null);
        makeSeance("Décembre", true, 49, premier.plusMonths(1), null);
        makeSeance("Programme", false, 0, premier.plusDays(3), null);

        assertThat(seanceRepository.findJournalEntre("testuser", premier, premier.plusMonths(1)))
                .extracting(Seance::getTitre).containsExactly("Dernier", "Premier");
    }

    @Test
    void findJournalEntre_seanceAPlusieursExercices_neSortQuUneFois() {
        LocalDateTime debut = LocalDateTime.of(2026, 11, 3, 18, 0);
        Seance seance = makeSeance("Push", true, 45, debut, null);
        ajouterExercice(seance, null);
        ajouterExercice(seance, null);
        em.flush();
        em.clear();

        assertThat(seanceRepository.findJournalEntre("testuser", debut, debut.plusDays(1))).singleElement()
                .satisfies(lue -> assertThat(lue.getExercices()).hasSize(2));
    }

    @Test
    void findBornes_plusieursSeances_rendLaPremiereEtLaDerniere() {
        LocalDateTime premiere = LocalDateTime.of(2025, 1, 12, 18, 0);
        makeSeance("Ancienne", true, 2, premiere, null);
        makeSeance("Récente", true, 48, premiere.plusMonths(20), null);
        makeSeance("Programme", false, 0, premiere.minusYears(1), null);

        BornesDuJournal bornes = seanceRepository.findBornes("testuser");

        assertThat(bornes.getPremiere()).isEqualTo(premiere);
        assertThat(bornes.getDerniere()).isEqualTo(premiere.plusMonths(20));
    }

    @Test
    void findBornes_aucuneSeance_rendDesBornesVides() {
        BornesDuJournal bornes = seanceRepository.findBornes("testuser");

        assertThat(bornes.getPremiere()).isNull();
        assertThat(bornes.getDerniere()).isNull();
    }

    @Test
    void findPassees_ditSiLaSeanceEstDuCardio() {
        LocalDateTime debut = LocalDateTime.of(2026, 11, 3, 18, 0);
        makeSeance("Vide", true, 45, debut, null);
        ajouterExercice(makeSeance("Course", true, 45, debut.plusDays(1), null), CardioType.values()[0]);
        Seance mixte = makeSeance("Mixte", true, 45, debut.plusDays(2), null);
        ajouterExercice(mixte, CardioType.values()[0]);
        ajouterExercice(mixte, null);
        em.flush();

        assertThat(seanceRepository.findPassees("testuser"))
                .extracting(SeancePassee::getDebut, SeancePassee::getDuCardio)
                .containsExactlyInAnyOrder(tuple(debut, false), tuple(debut.plusDays(1), true),
                        tuple(debut.plusDays(2), false));
    }

    @Test
    void findByHistoriqueTrue_returnsOnlyRealSessions() {
        makeSeance("RealSession", true, 1, LocalDateTime.now(), LocalDateTime.now());
        makeSeance("Template", false, 0, LocalDateTime.now(), null);

        List<Seance> results = seanceRepository
                .findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(user.getUsername());

        assertThat(results).hasSize(1);
        assertThat(results.get(0).getTitre()).isEqualTo("RealSession");
    }

    // WHY: [startSession] écrit la séance avant le moindre exercice. Une séance interactive
    // abandonnée en route reste donc en base sans un seul exercice, et le profil la comptait
    // parmi les dernières batailles.
    @Test
    void findByHistoriqueTrueAndExercicesIsNotEmpty_skipsSessionsThatNeverStarted() {
        // Given
        Seance reelle = makeSeance("RealSession", true, 1, LocalDateTime.now(), LocalDateTime.now());
        Exercice exo = new Exercice();
        exo.setNom("Squat");
        exo.setDisplayOrder(0);
        reelle.addExercice(exo);
        em.persist(reelle);
        makeSeance("Abandonnee", true, 1, LocalDateTime.now(), null);
        em.flush();
        em.clear();

        // When
        List<Seance> results = seanceRepository
                .findByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmptyOrderByStartTimeDesc(
                        user.getUsername(), Limit.of(6));

        // Then
        assertThat(results).extracting(Seance::getTitre).containsExactly("RealSession");
        assertThat(seanceRepository.countByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmpty(
                user.getUsername())).isEqualTo(1);
    }

    @Test
    void findByHistoriqueFalse_returnsOnlyTemplates() {
        makeSeance("RealSession", true, 1, LocalDateTime.now(), LocalDateTime.now());
        makeSeance("Template1", false, 0, LocalDateTime.now(), null);
        makeSeance("Template2", false, 0, LocalDateTime.now().minusDays(1), null);

        List<Seance> results = seanceRepository
                .findProgrammes(user.getUsername());

        assertThat(results).hasSize(2);
    }

    @Test
    void findProgrammes_leavesPreparedSessionsToTheirOwnList() {
        makeSeance("Template", false, 0, LocalDateTime.now(), null);
        makeSeance("Avant-hier", false, 0, LocalDateTime.now().minusDays(2), null).setPreparee(true);
        makeSeance("Ce matin", false, 0, LocalDateTime.now(), null).setPreparee(true);
        em.flush();

        assertThat(seanceRepository.findProgrammes(user.getUsername())).extracting(Seance::getTitre)
                .containsExactly("Template");
        assertThat(seanceRepository.findByUtilisateurUsernameAndPrepareeTrueOrderByStartTimeDesc(user.getUsername()))
                .extracting(Seance::getTitre).containsExactly("Ce matin", "Avant-hier");
    }

    @Test
    void findByHistoriqueFalse_orderedByDisplayOrderAsc() {
        makeSeance("Third", false, 0, LocalDateTime.now(), null, 2);
        makeSeance("First", false, 0, LocalDateTime.now().minusDays(5), null, 0);
        makeSeance("Second", false, 0, LocalDateTime.now().minusDays(1), null, 1);

        List<Seance> results = seanceRepository
                .findProgrammes(user.getUsername());

        assertThat(results).extracting(Seance::getTitre)
                .containsExactly("First", "Second", "Third");
    }

    @Test
    void findByHistoriqueFalse_displayOrderTie_fallsBackToStartTimeDesc() {
        // Same displayOrder → newer startTime wins (so brand-new programmes appear at top).
        makeSeance("Older Default", false, 0, LocalDateTime.now().minusDays(3), null, 0);
        makeSeance("Newer Default", false, 0, LocalDateTime.now(), null, 0);

        List<Seance> results = seanceRepository
                .findProgrammes(user.getUsername());

        assertThat(results.get(0).getTitre()).isEqualTo("Newer Default");
        assertThat(results.get(1).getTitre()).isEqualTo("Older Default");
    }

    @Test
    void countTotalSeriesForUserSince_countsCorrectly() {
        Seance session = makeSeance("Push", true, 1, LocalDateTime.now().minusDays(1), LocalDateTime.now());
        Exercice exo = new Exercice();
        exo.setNom("Bench");
        exo.setSeance(session);
        em.persist(exo);

        Serie s1 = new Serie();
        s1.setPoids(80);
        s1.setNombreReps(5);
        s1.setExercice(exo);
        Serie s2 = new Serie();
        s2.setPoids(85);
        s2.setNombreReps(4);
        s2.setExercice(exo);
        em.persist(s1);
        em.persist(s2);
        em.flush();

        Integer count = seanceRepository.countTotalSeriesForUserSince(
                user.getId(), LocalDateTime.now().minusDays(7));

        assertThat(count).isEqualTo(2);
    }

    @Test
    void countTotalSeriesForUserSince_excludesTemplates() {
        Seance template = makeSeance("Template", false, 0, LocalDateTime.now().minusDays(1), null);
        Exercice exo = new Exercice();
        exo.setNom("Squat");
        exo.setSeance(template);
        em.persist(exo);
        Serie s = new Serie();
        s.setPoids(100);
        s.setNombreReps(5);
        s.setExercice(exo);
        em.persist(s);
        em.flush();

        Integer count = seanceRepository.countTotalSeriesForUserSince(
                user.getId(), LocalDateTime.now().minusDays(7));

        assertThat(count).isEqualTo(0);
    }

    @Test
    void exercicesOrder_persistsAndReloadsByDisplayOrder() {
        Seance template = makeSeance("Push Day", false, 0, LocalDateTime.now(), null);

        // Insert in "wrong" PK/insertion order to prove sorting is by displayOrder, not by id.
        Exercice ohp = new Exercice();
        ohp.setNom("OHP");
        ohp.setDisplayOrder(2);
        Exercice bench = new Exercice();
        bench.setNom("Bench");
        bench.setDisplayOrder(0);
        Exercice dips = new Exercice();
        dips.setNom("Dips");
        dips.setDisplayOrder(1);
        template.addExercice(ohp);
        template.addExercice(bench);
        template.addExercice(dips);
        em.flush();
        em.clear();

        Seance reloaded = em.find(Seance.class, template.getId());
        assertThat(reloaded.getExercices())
                .extracting(Exercice::getNom)
                .containsExactly("Bench", "Dips", "OHP");

        // Reorder by swapping displayOrder values, then flush+reload.
        reloaded.getExercices().forEach(e -> {
            switch (e.getNom()) {
                case "OHP" -> e.setDisplayOrder(0);
                case "Bench" -> e.setDisplayOrder(1);
                case "Dips" -> e.setDisplayOrder(2);
            }
        });
        em.flush();
        em.clear();

        Seance afterReorder = em.find(Seance.class, template.getId());
        assertThat(afterReorder.getExercices())
                .extracting(Exercice::getNom)
                .containsExactly("OHP", "Bench", "Dips");
    }

    @Test
    void countTotalSeriesForUserSince_excludesBeyondDateRange() {
        Seance oldSession = makeSeance("OldPush", true, 1,
                LocalDateTime.now().minusDays(40), LocalDateTime.now().minusDays(40));
        Exercice exo = new Exercice();
        exo.setNom("OldBench");
        exo.setSeance(oldSession);
        em.persist(exo);
        Serie s = new Serie();
        s.setPoids(80);
        s.setNombreReps(5);
        s.setExercice(exo);
        em.persist(s);
        em.flush();

        Integer count = seanceRepository.countTotalSeriesForUserSince(
                user.getId(), LocalDateTime.now().minusDays(30));

        assertThat(count).isEqualTo(0);
    }

    // WHY: cette projection existe pour le push vers Google Health, qui tourne en @Async donc
    // sans session Hibernate : y lire seance.getUtilisateur().getUsername() lève une
    // LazyInitializationException. Le nom doit donc sortir sans initialiser le proxy.
    @Test
    void findUsernameBySeanceId_returnsTheOwnerWithoutLoadingTheSeance() {
        Seance seance = makeSeance("Push", true, 1, LocalDateTime.now().minusHours(2),
                LocalDateTime.now().minusHours(1));
        em.flush();

        Optional<String> username = seanceRepository.findUsernameBySeanceId(seance.getId());

        assertThat(username).contains("testuser");
    }

    @Test
    void findUsernameBySeanceId_unknownSeance_returnsEmpty() {
        assertThat(seanceRepository.findUsernameBySeanceId(-1L)).isEmpty();
    }
}
