package com.kronos.chiron.coach.persistence;

import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.ExerciceTelephoneDto;
import com.kronos.chiron.seance.dto.OrdreSeanceDto;
import com.kronos.chiron.seance.dto.RepereExerciceDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;
import com.kronos.chiron.seance.dto.SerieTelephoneDto;
import com.kronos.chiron.seance.model.TypeActionSeance;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import com.kronos.chiron.programme.dto.PropositionSeanceDto;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.service.ContexteAthleteService;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.CatalogueOutils.Issue;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.web.ErrorResponseException;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.TreeMap;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
@SpringBootTest
@ActiveProfiles("schema-it")
class CarnetDuCoachPersistenceTest {

    private static final String SQUAT = "Squat à la barre";
    private static final String POULIE = "Adduction de hanche poulie";
    private static final Map<String, String> CARNET = Map.of(
            "seance",
            "SELECT titre, historique, start_time, salle_id FROM seance WHERE utilisateur_id = ? ORDER BY id",
            "salle", "SELECT s.nom, x.exercice_definition_id, x.repere FROM salle s "
                    + "LEFT JOIN salle_exercice x ON x.salle_id = s.id WHERE s.utilisateur_id = ? "
                    + "ORDER BY s.id, x.exercice_definition_id",
            "exercice", "SELECT e.nom, e.commentaire, e.repos_secondes FROM exercice e "
                    + "JOIN seance s ON s.id = e.seance_id WHERE s.utilisateur_id = ? ORDER BY s.id, e.display_order",
            "serie",
            "SELECT r.poids, r.nombre_reps, r.commentaire FROM serie r JOIN exercice e ON e.id = r.exercice_id "
                    + "JOIN seance s ON s.id = e.seance_id WHERE s.utilisateur_id = ? ORDER BY r.id",
            "consommation", "SELECT jour, moment, aliment_id, quantite_g FROM consommation WHERE utilisateur_id = ? "
                    + "ORDER BY jour, aliment_id",
            "pesee", "SELECT jour, poids_kg FROM pesee WHERE utilisateur_id = ? ORDER BY jour",
            "etat", "SELECT date, sommeil_heures, fatigue, energie FROM etat_journalier WHERE utilisateur_id = ? "
                    + "ORDER BY date",
            "note", "SELECT type, content FROM chiron_memory_note WHERE utilisateur_id = ? ORDER BY content");

    private static final String PREPARATION = """
            {"titre": "Jambes du jour", "salle": "basic fit", "exercices": [
              {"nom": "%s", "series": 3, "reps": 8, "poids": 80, "repos": 150}]}
            """.formatted(SQUAT);

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void vraiSchema(DynamicPropertyRegistry registre) {
        registre.add("spring.flyway.enabled", () -> "true");
        registre.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
    }

    @MockitoBean
    private JavaMailSender courrier;

    @Autowired
    private CatalogueOutils catalogue;
    @Autowired
    private ActionCoachService actions;
    @Autowired
    private ContexteAthleteService contexte;
    @Autowired
    private UtilisateurRepository utilisateurs;
    @Autowired
    private ProgrammeService programmes;
    @Autowired
    private SeanceTelephoneService telephone;
    @Autowired
    private JdbcTemplate jdbc;

    private Long athlete;

    @BeforeEach
    void setUp() {
        athlete = compte("athlete");
    }

    @Test
    void enregistrerSeries_onAnEmptyLog_opensTheSessionThenUndoesEverything() {
        ecrireEtAnnuler("enregistrerSeries", """
                {"exercice": "%s", "series": [{"reps": 10, "poids": 60}, {"reps": 10, "poids": 60}]}
                """.formatted(SQUAT));
    }

    @Test
    void enregistrerSeries_onTheSameExercise_undoesOnlyTheAddedSets() {
        reussir("enregistrerSeries", series(SQUAT, 10, 60));

        Issue issue = ecrireEtAnnuler("enregistrerSeries", series(SQUAT, 8, 70));

        assertThat(issue.action().lignes()).anyMatch(ligne -> ligne.contains("70"));
        assertThat(carnet().get("serie")).hasSize(1);
    }

    @Test
    void enregistrerSeries_exerciseOutsideTheLibrary_isKeptAndSaysSo() {
        Issue issue = ecrireEtAnnuler("enregistrerSeries", series("Zorglub inversé", 10, 60));

        assertThat(issue.texte()).contains("hors bibliothèque");
    }

    @ParameterizedTest
    @CsvSource({"0, 60", "10, -5", "10, 5000"})
    void enregistrerSeries_impossibleValues_writeNothing(int reps, double poids) {
        assertThat(faire("enregistrerSeries", series(SQUAT, reps, poids)).erreur()).isTrue();
        assertThat(carnet().get("serie")).isEmpty();
    }

    @Test
    void corrigerSerie_wrongWeight_isFixedThenPutBack() {
        reussir("enregistrerSeries", series(SQUAT, 10, 60));

        Issue issue = ecrireEtAnnuler("corrigerSerie", "{\"poids\": 65}");

        assertThat(issue.texte()).contains("65");
    }

    @Test
    void demarrerSeance_thenTerminer_archivesTheSession() {
        ecrireEtAnnuler("demarrerSeance", "{\"titre\": \"Jambes\"}");
        reussir("enregistrerSeries", series(SQUAT, 10, 60));

        assertThat(reussir("terminerSeance", "{}").texte()).isNotBlank();
        assertThat(reussir("lireSeances", "{}").texte()).contains("10").contains("60");
        assertThat(reussir("lireExercice", "{\"exercice\": \"" + SQUAT + "\"}").texte()).contains("60");
        assertThat(reussir("lireMuscles", "{}").texte()).isNotBlank();
    }

    @Test
    void lireBilan_putsEveryKindOfDataSideBySide() {
        assertThat(reussir("lireBilan", "{}").texte()).startsWith("Rien d'enregistré");
        LocalDate avant = LocalDate.now().minusWeeks(2);
        semaine(avant, 80);
        semaine(avant.plusWeeks(1), 90);

        String bilan = reussir("lireBilan", "{\"nbSemaines\": 4}").texte();

        assertThat(bilan).contains("séances | séries").contains("quadriceps").contains("90 kg")
                .contains("poids kg").contains("Records").doesNotContain("8 à 80 kg");
    }

    @Test
    void enregistrerRepas_rawFoods_areLoggedThenRemoved() {
        Issue issue = ecrireEtAnnuler("enregistrerRepas",
                """
                        {"moment": "DEJEUNER", "mange": [{"nom": "Riz blanc", "grammes": 70}, {"nom": "Banane", "grammes": 120}]}
                        """);

        assertThat(issue.texte()).contains("kcal");
    }

    @Test
    void enregistrerRepas_cookedWeights_areConvertedToRaw() {
        Issue issue = ecrireEtAnnuler("enregistrerRepas", """
                {"moment": "DEJEUNER", "mange": [{"nom": "Riz blanc", "grammes": 200, "cuit": true},
                {"nom": "Poulet filet grillé", "grammes": 150}, {"nom": "Riz blanc", "grammes": 50, "cuit": false}]}
                """);

        assertThat(issue.texte()).contains("80 g (200 g cuits)").contains("200 g (150 g cuits)").contains("50 g,");
    }

    @Test
    void enregistrerRepas_preparedDish_keepsTheGivenValues() {
        Issue issue = reussir("enregistrerRepas", """
                {"moment": "DINER", "mange": [{"nom": "Lasagnes maison", "grammes": 300, "kcal": 450,
                "proteines": 24, "glucides": 42, "lipides": 20}]}
                """);

        assertThat(issue.texte()).contains("450 kcal");
        assertThat(reussir("lireNutrition", "{}").texte()).contains("Lasagnes maison");
        assertThat(reussir("lireNutrition", "{\"nbJours\": 7}").texte()).contains("450 kcal");
    }

    @Test
    void enregistrerRepas_oneUnknownFood_logsNothing() {
        Issue issue = faire("enregistrerRepas", """
                {"moment": "DINER", "mange": [{"nom": "Banane", "grammes": 120}, {"nom": "Zorglub", "grammes": 50}]}
                """);

        assertThat(issue.erreur()).isTrue();
        assertThat(issue.texte()).contains("Zorglub");
        assertThat(carnet().get("consommation")).isEmpty();
    }

    @Test
    void supprimerConsommations_thenUndone_bringsTheLinesBack() {
        reussir("enregistrerRepas", "{\"moment\": \"DINER\", \"mange\": [{\"nom\": \"Banane\", \"grammes\": 120}]}");
        Long ligne = jdbc.queryForObject("SELECT id FROM consommation WHERE utilisateur_id = ?", Long.class, athlete);

        ecrireEtAnnuler("supprimerConsommations", "{\"date\": \"" + LocalDate.now() + "\", \"ids\": [" + ligne + "]}");
    }

    @Test
    void enregistrerPesee_overAnExistingOne_putsTheOldOneBack() {
        ecrireEtAnnuler("enregistrerPesee", "{\"poids\": 82.4}");
        reussir("enregistrerPesee", "{\"poids\": 82.4}");

        ecrireEtAnnuler("enregistrerPesee", "{\"poids\": 81.9}");

        assertThat(reussir("lireCorps", "{}").texte()).contains("82,4 kg");
    }

    @Test
    void enregistrerEtat_onlyWhatWasSaid_isWrittenThenUndone() {
        ecrireEtAnnuler("enregistrerEtat", "{\"fatigue\": 4}");
        reussir("enregistrerEtat", "{\"sommeilHeures\": 7.5}");

        ecrireEtAnnuler("enregistrerEtat", "{\"fatigue\": 2}");

        assertThat(reussir("lireRecuperation", "{}").texte()).contains("7,5");
    }

    @Test
    void notes_savedThenForgotten_canBeUndoneBothWays() {
        ecrireEtAnnuler("enregistrerNote", "{\"type\": \"BLESSURE\", \"contenu\": \"Épaule droite fragile\"}");
        reussir("enregistrerNote", "{\"type\": \"BLESSURE\", \"contenu\": \"Épaule droite fragile\"}");
        Long note = jdbc.queryForObject("SELECT id FROM chiron_memory_note WHERE utilisateur_id = ?", Long.class,
                athlete);

        ecrireEtAnnuler("oublierNote", "{\"id\": " + note + "}");

        assertThat(contexte.decrire(athlete)).contains("Épaule droite fragile");
    }

    @Test
    void enregistrerNote_alreadyKnown_isNotWrittenTwice() {
        reussir("enregistrerNote", "{\"type\": \"PREFERENCE\", \"contenu\": \"Pas de course\"}");

        Issue issue = reussir("enregistrerNote", "{\"type\": \"PREFERENCE\", \"contenu\": \"pas de course\"}");

        assertThat(issue.texte()).startsWith("Déjà noté");
        assertThat(carnet().get("note")).hasSize(1);
    }

    @Test
    void programmes_createdThenModified_canBeUndoneBothWays() {
        String creation = """
                {"titre": "Bas du corps", "exercices": [
                  {"nom": "%s", "series": 3, "reps": 8, "poids": 80, "repos": 150, "consigne": "Descends lentement"},
                  {"nom": "Fentes", "series": 3, "reps": 12}]}
                """.formatted(SQUAT);
        ecrireEtAnnuler("creerProgramme", creation);
        Issue cree = reussir("creerProgramme", creation);
        Long programme = jdbc.queryForObject(
                "SELECT id FROM seance WHERE utilisateur_id = ? AND historique = false", Long.class, athlete);

        ecrireEtAnnuler("modifierProgramme", """
                {"programmeId": %d, "modifications": [
                  {"action": "REGLER", "position": 1, "nomActuel": "%s", "repos": 90}]}
                """.formatted(programme, SQUAT));

        assertThat(cree.action().titre()).contains("Bas du corps");
        assertThat(reussir("lireProgrammes", "{}").texte()).contains("Descends lentement").contains("150");
        assertThat(reussir("proposerRotation", "{}").texte()).isNotBlank();
    }

    @Test
    void preparerSeance_staysOutOfTheProgrammesAndCanBeModifiedAndUndone() {
        reussir("creerProgramme", """
                {"titre": "Bas du corps", "exercices": [{"nom": "%s", "series": 3, "reps": 8, "poids": 80}]}
                """.formatted(SQUAT));
        reussir("enregistrerSalle", "{\"nom\": \"Basic-Fit\", \"machines\": []}");

        ecrireEtAnnuler("preparerSeance", PREPARATION);
        Issue prete = reussir("preparerSeance", PREPARATION);
        Long preparee = programmes.getPreparees(nom()).getFirst().getId();
        ecrireEtAnnuler("modifierProgramme", """
                {"programmeId": %d, "modifications": [
                  {"action": "REGLER", "position": 1, "nomActuel": "%s", "repos": 90}]}
                """.formatted(preparee, SQUAT));

        assertThat(prete.texte()).contains("sur l'accueil", "« Basic-Fit »", "Séance préparée #" + preparee);
        assertThat(prete.action().titre()).isEqualTo("Séance « Jambes du jour » préparée");
        assertThat(programmes.getProgrammes(nom())).extracting(Seance::getTitre).containsExactly("Bas du corps");
        assertThat(programmes.getPropositions(nom())).extracting(PropositionSeanceDto::titre)
                .containsExactly("Bas du corps");
        assertThat(programmes.getPropositionsPreparees(nom())).singleElement()
                .satisfies(p -> assertThat(p.titre()).isEqualTo("Jambes du jour"))
                .satisfies(p -> assertThat(p.nbSeries()).isEqualTo(3));
        assertThat(reussir("lireProgrammes", "{}").texte()).contains("Séance préparée #" + preparee,
                "Programme #", "À faire ensuite, d'après son cycle : « Bas du corps »");
        assertThat(reussir("preparerSeance", PREPARATION).texte()).contains("Déjà préparées et pas encore faites",
                "(#" + preparee + ")");
    }

    @Test
    void preparerSeance_onceDone_leavesTheHomeEvenWhenThePhoneSendsItTwice() {
        reussir("enregistrerSalle", "{\"nom\": \"Basic-Fit\", \"machines\": []}");
        reussir("preparerSeance", PREPARATION);
        Long preparee = programmes.getPreparees(nom()).getFirst().getId();
        LocalDateTime debut = LocalDateTime.now().minusHours(1);
        SeanceDto faite = new SeanceDto(null, "Jambes du jour", null, debut, debut.plusMinutes(50), 1, true, null,
                List.of(), preparee, "envoi-unique", null, null, null);

        Long recue = programmes.sauvegarderProgramme(nom(), faite).getId();
        Long renvoyee = programmes.sauvegarderProgramme(nom(), faite).getId();

        assertThat(renvoyee).isEqualTo(recue);
        assertThat(programmes.getPreparees(nom())).isEmpty();
        assertThat(programmes.getProgrammes(nom())).isEmpty();
        assertThat(jdbc.queryForList("SELECT historique FROM seance WHERE utilisateur_id = ?", Boolean.class, athlete))
                .containsExactly(true);
    }

    @Test
    void preparerSeance_withoutLoad_saysTheAppStartsFromTheLastOne() {
        Issue prete = reussir("preparerSeance", """
                {"titre": "Jambes", "exercices": [{"nom": "%s", "series": 3, "reps": 8}]}
                """.formatted(SQUAT));

        assertThat(prete.texte()).contains("Sans charge visée : " + SQUAT + ". L'application reprendra sa dernière");
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"titre\": \"Jambes\", \"exercices\": []}",
            "{\"titre\": \" \", \"exercices\": [{\"nom\": \"Fentes\", \"series\": 3, \"reps\": 8}]}",
            "{\"titre\": \"Jambes\", \"exercices\": [{\"nom\": \"Fentes\", \"series\": 3, \"reps\": 8}], "
                    + "\"salle\": \"Inconnue\"}"})
    void preparerSeance_missingOrUnknownInformation_writesNothing(String arguments) {
        assertThat(faire("preparerSeance", arguments).erreur()).isTrue();
        assertThat(carnet().get("seance")).isEmpty();
    }

    private String nom() {
        return utilisateurs.findById(athlete).orElseThrow().getUsername();
    }

    @Test
    void creerProgramme_byIdentifierOrApproximateName_saysWhatWasRetained() {
        Long squat = jdbc.queryForObject("SELECT id FROM exercice_definition WHERE nom_fr = ?", Long.class, SQUAT);

        Issue cree = ecrireEtAnnuler("creerProgramme", """
                {"titre": "Machines", "exercices": [
                  {"nom": "#%d", "series": 3, "reps": 8, "poids": 80},
                  {"nom": "Low Row", "series": 3, "reps": 12}]}
                """.formatted(squat));

        assertThat(cree.texte()).contains("1. " + SQUAT, "« Low Row » → ", "Sans charge visée : ")
                .doesNotContain("« #");
        assertThat(cree.action().lignes().getFirst()).startsWith(SQUAT);
    }

    @Test
    void creerProgramme_unknownIdentifier_writesNothing() {
        Issue issue = faire("creerProgramme", """
                {"titre": "Machines", "exercices": [{"nom": "#99999999", "series": 3, "reps": 8}]}
                """);

        assertThat(issue.erreur()).isTrue();
        assertThat(carnet().get("seance")).isEmpty();
    }

    @Test
    void enregistrerSeries_byIdentifier_joinsTheExerciseAlreadyOpen() {
        Long squat = jdbc.queryForObject("SELECT id FROM exercice_definition WHERE nom_fr = ?", Long.class, SQUAT);
        reussir("enregistrerSeries", series(SQUAT, 10, 60));

        Issue issue = ecrireEtAnnuler("enregistrerSeries", series("#" + squat, 8, 70));

        assertThat(issue.texte()).contains("2 série(s)").doesNotContain("n'existe pas");
        assertThat(ecrireEtAnnuler("corrigerSerie", "{\"exercice\": \"#" + squat + "\", \"reps\": 9}").texte())
                .contains(SQUAT);
    }

    @Test
    void chercherExercices_assistant_getsTheWholeListOfMachines() {
        Integer machines = jdbc.queryForObject(
                "SELECT count(*) FROM exercice_definition WHERE type_equipement = 'MACHINE'", Integer.class);

        Issue issue = catalogue.executer("chercherExercices", "{\"materiel\": \"MACHINE\"}",
                Tour.deLAssistant(athlete));

        assertThat(issue.texte().lines().filter(ligne -> ligne.startsWith("#"))).hasSize(machines);
    }

    @Test
    void enregistrerSalle_newThenCompleted_canBeUndoneBothWays() {
        Issue creee = ecrireEtAnnuler("enregistrerSalle", salle("Basic-Fit", POULIE, "deuxième rangée"));
        assertThat(creee.texte()).contains("créée", "1 exercice(s)");
        reussir("enregistrerSalle", salle("Basic-Fit", POULIE, "deuxième rangée"));

        Issue completee = ecrireEtAnnuler("enregistrerSalle", salle("basic fit", SQUAT, null));

        assertThat(completee.texte()).contains("« Basic-Fit » complétée", "2 exercice(s)");
        assertThat(reussir("lireSalles", "{}").texte()).contains("« Basic-Fit »", POULIE, "deuxième rangée")
                .doesNotContain(SQUAT);
    }

    @Test
    void enregistrerSalle_unknownMachine_createsNothing() {
        assertThat(faire("enregistrerSalle", salle("Basic-Fit", "Zorglub inversé", null)).erreur()).isTrue();

        assertThat(carnet().get("salle")).isEmpty();
    }

    @Test
    void enregistrerSalle_aSecondGym_namesTheOthersSoATypoIsSeen() {
        reussir("enregistrerSalle", salle("Basic-Fit", SQUAT, null));

        assertThat(reussir("enregistrerSalle", salle("Basic-Fite", SQUAT, null)).texte())
                .contains("Autres salles : Basic-Fit");
    }

    @Test
    void demarrerSeance_inAGym_comparesTheMachineWithinItAndFillsItsList() {
        reussir("enregistrerSalle", "{\"nom\": \"Basic-Fit\", \"machines\": []}");
        reussir("enregistrerSalle", "{\"nom\": \"Bureau\", \"machines\": []}");
        reussir("demarrerSeance", "{\"titre\": \"Pull\", \"salle\": \"Basic-Fit\"}");
        reussir("enregistrerSeries", series(POULIE, 10, 60));
        reussir("terminerSeance", "{}");
        reussir("demarrerSeance", "{\"titre\": \"Pull\", \"salle\": \"bureau\"}");

        Issue auBureau = reussir("enregistrerSeries", series(POULIE, 10, 45));

        assertThat(auBureau.texte()).contains("Première fois dans cette salle", "60");
        assertThat(reussir("terminerSeance", "{}").texte()).doesNotContain("la fois précédente", "RECORD");
        assertThat(reussir("lireSalles", "{\"nom\": \"Bureau\"}").texte()).contains(POULIE).doesNotContain("Basic-Fit");
        assertThat(reussir("lireExercice", "{\"exercice\": \"" + POULIE + "\"}").texte())
                .contains("à « Basic-Fit »", "à « Bureau »", "au sein d'une même salle");
    }

    @Test
    void demarrerSeance_unknownGym_startsNothingAndNamesTheKnownOnes() {
        reussir("enregistrerSalle", salle("Basic-Fit", SQUAT, null));

        Issue issue = faire("demarrerSeance", "{\"titre\": \"Pull\", \"salle\": \"Fitness Park\"}");

        assertThat(issue.erreur()).isTrue();
        assertThat(issue.texte()).contains("Basic-Fit");
        assertThat(carnet().get("seance")).isEmpty();
    }

    @Test
    void annuler_dataChangedSince_isRefusedAndKeepsTheData() {
        Issue premiere = reussir("enregistrerSeries", series(SQUAT, 10, 60));
        reussir("corrigerSerie", "{\"poids\": 65}");

        assertThatThrownBy(() -> actions.annuler(athlete, premiere.action().id()))
                .isInstanceOf(ErrorResponseException.class);
        assertThat(carnet().get("serie")).hasSize(1);
    }

    @Test
    void annuler_actionOfSomeoneElse_isNotFound() {
        Issue mienne = reussir("enregistrerPesee", "{\"poids\": 80}");

        assertThatThrownBy(() -> actions.annuler(compte("curieux"), mienne.action().id()))
                .isInstanceOf(ErrorResponseException.class);
        assertThat(carnet().get("pesee")).hasSize(1);
    }

    @Test
    void annulerAction_askedToTheCoach_undoesIt() {
        Issue pesee = reussir("enregistrerPesee", "{\"poids\": 80}");

        Issue annulation = reussir("annulerAction", "{\"id\": " + pesee.action().id() + "}");

        assertThat(annulation.action().annulee()).isTrue();
        assertThat(carnet().get("pesee")).isEmpty();
    }

    // WHY: le modèle répète parfois un appel dans la même réponse. Dans un autre message, « encore 10 à
    // 60 » est une vraie série de plus.
    @Test
    void sameCallTwice_inOneTurn_isWrittenOnce_butAgainInTheNextTurn() {
        Tour tour = Tour.duCoach(athlete, null, UUID.randomUUID().toString(), false);
        catalogue.executer("enregistrerSeries", series(SQUAT, 10, 60), tour);

        Issue repetee = catalogue.executer("enregistrerSeries", series(SQUAT, 10, 60), tour);
        assertThat(repetee.texte()).startsWith("Déjà fait");
        assertThat(carnet().get("serie")).hasSize(1);

        reussir("enregistrerSeries", series(SQUAT, 10, 60));
        assertThat(carnet().get("serie")).hasSize(2);
    }

    @Test
    void sessionHeldOnThePhone_isNeverWrittenFromHere() {
        Tour telephone = Tour.duCoach(athlete, null, "tour-vocal", true);

        assertThat(catalogue.executer("enregistrerSeries", series(SQUAT, 10, 60), telephone).erreur()).isTrue();
        assertThat(catalogue.executer("terminerSeance", "{}", telephone).erreur()).isTrue();
        assertThat(carnet().get("seance")).isEmpty();
    }

    @Test
    void lireSeanceEnCours_sessionOpenInTheApp_showsEverySetAndTheDisplayedExercise() {
        ouvrirSurLeTelephone();

        assertThat(reussir("lireSeanceEnCours", "{}").texte()).contains("« Push »", "À l'écran en ce moment",
                "1. Développé couché", "série 1 8 à 80 kg faite, série 2 8 à 80 kg à faire", "2. Dips", "← affiché");
        assertThat(contexte.decrire(athlete)).contains("Développé couché 1/2 séries", "modifierSeanceEnCours");
    }

    @Test
    void modifierSeanceEnCours_reachesThePhoneWithItsLandmarksThenIsReportedApplied() {
        ouvrirSurLeTelephone();

        Issue issue = reussir("modifierSeanceEnCours", """
                {"changements": [
                  {"action": "CORRIGER_SERIE", "position": 1, "nomActuel": "developpe couche", "serie": 2, "poids": 85},
                  {"action": "REMPLACER", "position": 2, "nomActuel": "Dips", "exercice": "%s", "nombre": 3, "reps": 5},
                  {"action": "AJOUTER_SERIES", "position": 3, "reps": 5, "poids": 100, "faite": true}]}
                """.formatted(SQUAT));

        OrdreSeanceDto ordre = attendus().getFirst();
        assertThat(ordre.actions()).extracting(ActionSeanceDto::type).containsExactly(TypeActionSeance.CORRIGER_SERIE,
                TypeActionSeance.RETIRER_EXERCICE, TypeActionSeance.AJOUTER_EXERCICE, TypeActionSeance.AJOUTER_SERIES);
        assertThat(ordre.reperes()).containsExactly(new RepereExerciceDto("a", List.of("a1", "a2")),
                new RepereExerciceDto("b", List.of("b1")));
        assertThat(issue.action().lignes()).contains("Dips remplacé par " + SQUAT + " : 3 × 5 reps");
        assertThat(reussir("lireSeanceEnCours", "{}").texte()).contains("pas encore appliqué");

        telephone.conclure(pseudo(), ordre.id(), true);

        assertThat(attendus()).isEmpty();
        assertThat(reussir("lireSeanceEnCours", "{}").texte()).contains(": appliqué");
        assertThatThrownBy(() -> actions.annuler(athlete, issue.action().id())).hasMessageContaining("déjà passé");
    }

    @Test
    void modifierSeanceEnCours_undoneBeforeThePhoneFetchesIt_neverReachesIt() {
        ouvrirSurLeTelephone();
        Issue issue = reussir("modifierSeanceEnCours", retirer(2, "Dips"));

        assertThat(actions.annuler(athlete, issue.action().id()).annulee()).isTrue();

        assertThat(attendus()).isEmpty();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {"1 | Dips | est « Développé couché »",
            "7 | Dips | Aucun exercice à la position 7",
            "2 | '' | nomActuel"})
    void modifierSeanceEnCours_wrongTarget_sendsNothing(int position, String nomActuel, String message) {
        ouvrirSurLeTelephone();

        Issue issue = faire("modifierSeanceEnCours", retirer(position, nomActuel));

        assertThat(issue.erreur()).isTrue();
        assertThat(issue.texte()).contains(message);
        assertThat(attendus()).isEmpty();
    }

    @Test
    void modifierSeanceEnCours_withoutOpenSession_saysSo() {
        assertThat(faire("modifierSeanceEnCours", retirer(1, "Dips")).texte()).contains("Aucune séance ouverte");
    }

    @Test
    void sessionOpenInTheApp_isNeverDoubledByTheOtherTools_untilItEnds() {
        ouvrirSurLeTelephone();
        assertThat(faire("enregistrerSeries", series(SQUAT, 10, 60)).texte()).contains("modifierSeanceEnCours");
        assertThat(faire("demarrerSeance", "{\"titre\": \"Push\"}").erreur()).isTrue();
        reussir("modifierSeanceEnCours", retirer(2, "Dips"));

        telephone.oublier(pseudo(), "autre-seance");
        assertThat(attendus()).hasSize(1);
        telephone.oublier(pseudo(), "push-1");

        assertThat(attendus()).isEmpty();
        reussir("enregistrerSeries", series(SQUAT, 10, 60));
    }

    @Test
    void ordre_ofSomeoneElse_cannotBeConcluded() {
        ouvrirSurLeTelephone();
        reussir("modifierSeanceEnCours", retirer(2, "Dips"));
        Long intrus = compte("intrus");

        telephone.conclure(utilisateurs.findById(intrus).orElseThrow().getUsername(), attendus().getFirst().id(), true);

        assertThat(attendus()).hasSize(1);
    }

    @Test
    void anotherAthlete_isReadableOnlyWhenPublic() {
        Long prive = compte("prive");
        String nom = utilisateurs.findById(prive).orElseThrow().getUsername();

        assertThat(faire("lireSeances", "{\"athlete\": \"" + nom + "\"}").erreur()).isTrue();
    }

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "lireProfil | {}", "lireSeances | {}", "lireMuscles | {}", "lireProgrammes | {}", "lireRecuperation | {}",
            "lireActivites | {}", "lireNutrition | {}", "lireNutrition | {\"nbJours\": 30}", "lirePlanRepas | {}",
            "lireCorps | {}", "lireSalles | {}", "lireSeanceEnCours | {}", "lireNotes | {}",
            "lireNotes | {\"exercice\": \"Squat\"}",
            "chercherExercices | {\"texte\": \"développé couché\"}",
            "chercherAliments | {\"noms\": [\"riz blanc cuit\"]}",
            "expliquerFonctionnement | {\"partie\": \"APERCU\"}", "lireExercice | {\"exercice\": \"Squat\"}"})
    void everyReading_onAnEmptyAccount_answersSomething(String outil, String arguments) {
        assertThat(reussir(outil, arguments).texte()).isNotBlank();
    }

    @Test
    void lireContexte_newAccount_staysShortAndGivesTheDate() {
        assertThat(contexte.decrire(athlete)).contains(LocalDate.now().toString()).hasSizeLessThan(1500);
    }

    private void ouvrirSurLeTelephone() {
        telephone.suivre(pseudo(), new SeanceTelephoneDto("push-1", "Push", LocalDateTime.now(), null, 2, List.of(
                new ExerciceTelephoneDto("a", "Développé couché", null, null, null, false, 1, false,
                        List.of(new SerieTelephoneDto("a1", 80.0, 8, true),
                                new SerieTelephoneDto("a2", 80.0, 8, false))),
                new ExerciceTelephoneDto("b", "Dips", null, null, null, false, 1, false,
                        List.of(new SerieTelephoneDto("b1", null, 10, false))))));
    }

    private List<OrdreSeanceDto> attendus() {
        return telephone.ordresEnAttente(pseudo(), "push-1");
    }

    private String pseudo() {
        return utilisateurs.findById(athlete).orElseThrow().getUsername();
    }

    private static String retirer(int position, String nomActuel) {
        return "{\"changements\": [{\"action\": \"RETIRER_EXERCICE\", \"position\": %d, \"nomActuel\": \"%s\"}]}"
                .formatted(position, nomActuel);
    }

    private Issue ecrireEtAnnuler(String outil, String arguments) {
        Map<String, List<Map<String, Object>>> avant = carnet();
        Issue issue = reussir(outil, arguments);
        assertThat(carnet()).as("%s n'a rien écrit", outil).isNotEqualTo(avant);
        assertThat(issue.action().annulable()).isTrue();

        assertThat(actions.annuler(athlete, issue.action().id()).annulee()).isTrue();

        assertThat(carnet()).as("%s n'est pas entièrement annulé", outil).isEqualTo(avant);
        return issue;
    }

    private void semaine(LocalDate jour, double poids) {
        Long seance = jdbc.queryForObject("INSERT INTO seance (titre, historique, week_number, start_time, end_time, "
                + "utilisateur_id) VALUES ('Jambes', true, 1, ?, ?, ?) RETURNING id", Long.class,
                jour.atTime(18, 0), jour.atTime(19, 0), athlete);
        Long exercice = jdbc.queryForObject("INSERT INTO exercice (nom, seance_id, exercice_definition_id, charges, "
                + "unilateral, display_order) VALUES (?, ?, (SELECT id FROM exercice_definition WHERE nom_fr = ?), 1, "
                + "false, 0) RETURNING id", Long.class, SQUAT, seance, SQUAT);
        jdbc.update("INSERT INTO serie (exercice_id, nombre_reps, poids) VALUES (?, 8, ?)", exercice, poids);
        jdbc.update("INSERT INTO pesee (utilisateur_id, jour, poids_kg) VALUES (?, ?, 80)", athlete, jour);
    }

    private Issue reussir(String outil, String arguments) {
        Issue issue = faire(outil, arguments);
        assertThat(issue.erreur()).as("%s : %s", outil, issue.texte()).isFalse();
        return issue;
    }

    private Issue faire(String outil, String arguments) {
        return catalogue.executer(outil, arguments,
                Tour.duCoach(athlete, null, UUID.randomUUID().toString(), false));
    }

    private Map<String, List<Map<String, Object>>> carnet() {
        Map<String, List<Map<String, Object>>> photo = new TreeMap<>();
        CARNET.forEach((nom, requete) -> photo.put(nom, jdbc.queryForList(requete, athlete)));
        return photo;
    }

    private static String series(String exercice, int reps, double poids) {
        return "{\"exercice\": \"%s\", \"series\": [{\"reps\": %d, \"poids\": %s}]}".formatted(exercice, reps, poids);
    }

    private static String salle(String nom, String exercice, String repere) {
        return "{\"nom\": \"%s\", \"machines\": [{\"exercice\": \"%s\"%s}]}".formatted(nom, exercice,
                repere == null ? "" : ", \"repere\": \"" + repere + "\"");
    }

    private Long compte(String nom) {
        return utilisateurs
                .save(Utilisateur.builder().username(nom + "-" + UUID.randomUUID().toString().substring(0, 8))
                        .password("x").role(Role.USER).isPublic(false).build())
                .getId();
    }
}
