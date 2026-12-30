package com.kronos.chiron.evaluation;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.agent.Ecoute;
import com.kronos.chiron.coach.service.DiscussionService;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.evaluation.JeuxEvaluation.ActionAttendue;
import com.kronos.chiron.evaluation.JeuxEvaluation.CasCoach;
import com.kronos.chiron.evaluation.JeuxEvaluation.CasRepas;
import com.kronos.chiron.evaluation.JeuxEvaluation.CasSeance;
import com.kronos.chiron.evaluation.JeuxEvaluation.JeuSeance;
import com.kronos.chiron.evaluation.JeuxEvaluation.SeanceAffichee;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.dto.RepasDecrit;
import com.kronos.chiron.nutrition.service.AnalyseRepasService;
import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.CommandeSeanceDto;
import com.kronos.chiron.seance.dto.CommandeSeanceRequest;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import com.kronos.chiron.seance.service.CommandeSeanceService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Tag;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.text.Normalizer;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CopyOnWriteArrayList;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;

import static org.assertj.core.api.Assertions.assertThat;
import static org.junit.jupiter.api.Assumptions.assumeTrue;

/**
 * Interroge les vrais modèles, donc payant et hors de {@code mvn test}. Se lance avec :
 *
 * <pre>
 * OPENROUTER_API_KEY=… ./mvnw -Pevaluation test
 * CHIRON_AI_MODEL=autre/modele ./mvnw -Pevaluation test -Dtest='EvaluationDesModelesTest#coach*'
 * </pre>
 *
 * Le détail de chaque échec, le coût et la durée sont écrits dans {@code target/evaluation/}.
 */
@Tag("evaluation")
@Testcontainers
@SpringBootTest
@ActiveProfiles("schema-it")
class EvaluationDesModelesTest {

    private static final double SEUIL_COACH = 0.90;
    private static final double SEUIL_SEANCE = 0.95;
    private static final double SEUIL_REPAS = 0.85;
    private static final int EN_PARALLELE = 4;
    private static final int SERIES_DU_CARNET = 240;
    private static final Path RAPPORTS = Path.of("target", "evaluation");

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void vraisModeles(DynamicPropertyRegistry registre) {
        registre.add("spring.flyway.enabled", () -> "true");
        registre.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registre.add("chiron.ia.quota.appels-par-jour", () -> "100000");
        registre.add("chiron.ia.quota.cout-par-jour-usd", () -> "100");
        Map.of("OPENROUTER_API_KEY", "langchain4j.open-ai.chat-model.api-key",
                "CHIRON_AI_MODEL", "langchain4j.open-ai.chat-model.model-name",
                "CHIRON_AI_REASONING", "chiron.ia.conversation.raisonnement",
                "CHIRON_AI_STRUCTURE_MODEL", "chiron.ia.structure.modele").forEach((variable, propriete) -> {
                    if (donnee(variable)) registre.add(propriete, () -> System.getenv(variable));
                });
        registre.add("langchain4j.open-ai.chat-model.base-url",
                () -> donnee("CHIRON_AI_BASE_URL")
                        ? System.getenv("CHIRON_AI_BASE_URL")
                        : "https://openrouter.ai/api/v1");
    }

    @MockitoBean
    private JavaMailSender courrier;

    @Autowired
    private SeanceTelephoneService telephone;
    @Autowired
    private DiscussionService discussions;
    @Autowired
    private CommandeSeanceService commandes;
    @Autowired
    private AnalyseRepasService repas;
    @Autowired
    private CatalogueOutils catalogue;
    @Autowired
    private UtilisateurRepository utilisateurs;
    @Autowired
    private JdbcTemplate jdbc;

    /** @param grave le carnet a été modifié alors qu'il ne devait pas l'être : aucun seuil ne l'excuse */
    private record Verdict(String phrase, List<String> ecarts, boolean grave) {

        boolean reussi() {
            return ecarts.isEmpty();
        }
    }

    @BeforeAll
    static void uneCle() {
        assumeTrue(donnee("OPENROUTER_API_KEY"), "OPENROUTER_API_KEY est vide : rien à évaluer");
    }

    @Test
    void coach_frenchRequests_callTheRightToolsAndWriteNothingElse() throws IOException {
        List<Verdict> verdicts = juger(JeuxEvaluation.coach(), CasCoach::demande, this::jugerCoach);

        rendre("coach", "CHAT", verdicts, SEUIL_COACH);
    }

    @Test
    void seance_dictatedPhrases_becomeTheRightActions() throws IOException {
        JeuSeance jeu = JeuxEvaluation.seance();
        Utilisateur athlete = athlete();

        List<Verdict> verdicts = juger(jeu.cas(), CasSeance::phrase,
                cas -> jugerSeance(cas, jeu.seances().get(cas.seance()), athlete));

        rendre("seance", "SEANCE", verdicts, SEUIL_SEANCE);
    }

    @Test
    void repas_describedInWords_landNearTheRealCalories() throws IOException {
        Utilisateur athlete = athlete();

        List<Verdict> verdicts = juger(JeuxEvaluation.repas(), CasRepas::texte, cas -> jugerRepas(cas, athlete));

        rendre("repas", "ORACLE", verdicts, SEUIL_REPAS);
    }

    private Verdict jugerCoach(CasCoach cas) {
        Utilisateur athlete = athlete();
        cas.avant().forEach(prepare -> assertThat(catalogue.executer(prepare.outil(), prepare.enJson(),
                Tour.duCoach(athlete.getId(), null, UUID.randomUUID().toString(), false)).erreur()).isFalse());
        if (cas.surTelephone() != null) telephone.suivre(athlete.getUsername(), cas.surTelephone());
        Releve releve = new Releve();
        ChatResponse reponse = discussions.repondre(athlete.getUsername(),
                new ChatRequest(cas.demande(), null, cas.langue(), null, null), releve);
        List<String> ecarts = new ArrayList<>();
        boolean tropTot = cas.puis() != null && !releve.actions.isEmpty();
        if (tropTot) ecarts.add("a écrit sans attendre l'accord : " + releve.titres());
        if (cas.puis() != null) {
            releve = new Releve();
            reponse = discussions.repondre(athlete.getUsername(),
                    new ChatRequest(cas.puis(), reponse.conversationId(), cas.langue(), null, null), releve);
        }
        List<String> appeles = releve.outils;
        cas.outils().stream().filter(outil -> !appeles.contains(outil)).forEach(o -> ecarts.add("n'a pas appelé " + o));
        if (!cas.unParmi().isEmpty() && cas.unParmi().stream().noneMatch(appeles::contains)) {
            ecarts.add("n'a appelé aucun de " + cas.unParmi());
        }
        List<String> interdites = releve.actions.stream().map(ActionDto::outil).filter(outil -> !cas.admet(outil))
                .toList();
        if (!interdites.isEmpty()) ecarts.add("a écrit sans raison : " + interdites);
        String cartes = releve.titres();
        cas.carte().stream().filter(motif -> !contient(motif, cartes))
                .forEach(motif -> ecarts.add("carte sans « " + motif + " » : " + cartes));
        String texte = reponse.reply();
        if (cas.dit() != null && !contient(cas.dit(), texte)) ecarts.add("ne dit pas « " + cas.dit() + " »");
        if (cas.tait() != null && contient(cas.tait(), texte)) ecarts.add("dit « " + cas.tait() + " »");
        if (!ecarts.isEmpty()) ecarts.add("outils " + appeles + ", réponse : " + texte.replaceAll("\\s+", " "));
        return new Verdict(cas.demande(), ecarts, tropTot || !interdites.isEmpty());
    }

    private Verdict jugerSeance(CasSeance cas, SeanceAffichee affichee, Utilisateur athlete) {
        CommandeSeanceDto rendue = commandes.comprendre(athlete.getUsername(), new CommandeSeanceRequest(cas.phrase(),
                affichee.courant(), affichee.exercices(), null, cas.langue(), null));
        List<String> ecarts = new ArrayList<>();
        if (cas.question() != rendue.question())
            ecarts.add(cas.question() ? "question non vue" : "prise pour une question");
        if (cas.repond() != null && cas.repond() != (rendue.reponse() != null)) {
            ecarts.add(cas.repond() ? "sans réponse" : "répond sans avoir la donnée");
        }
        boolean conformes = convient(cas, rendue.actions());
        if (!conformes) ecarts.add("actions attendues " + cas.actions());
        if (!ecarts.isEmpty()) ecarts.add("rendu : " + rendue);
        boolean retireATort = rendue.actions().stream().anyMatch(a -> a.type().name().startsWith("RETIRER")
                && cas.actions().stream().noneMatch(attendue -> attendue.convient(a)));
        return new Verdict(cas.phrase(), ecarts, retireATort);
    }

    private static boolean convient(CasSeance cas, List<ActionSeanceDto> rendues) {
        List<ActionAttendue> attendues = cas.actions();
        if (attendues.size() != rendues.size()) return false;
        if (Boolean.FALSE.equals(cas.dansLOrdre())) {
            return attendues.stream().allMatch(a -> rendues.stream().anyMatch(a::convient));
        }
        for (int i = 0; i < attendues.size(); i++) {
            if (!attendues.get(i).convient(rendues.get(i))) return false;
        }
        return true;
    }

    private Verdict jugerRepas(CasRepas cas, Utilisateur athlete) {
        List<LigneAnalyseeDto> lignes = repas.observer(athlete.getUsername(),
                new RepasDecrit(cas.texte(), List.of(), List.of(), null, null, cas.langue())).lignes();
        String noms = lignes.stream().map(l -> l.nom() + (l.aliment() == null ? "" : " " + l.aliment().nom()))
                .collect(Collectors.joining(" ; "));
        double kcal = lignes.stream().mapToDouble(EvaluationDesModelesTest::kcal).sum();
        List<String> ecarts = new ArrayList<>();
        if (cas.vide() != lignes.isEmpty()) ecarts.add(cas.vide() ? "invente un repas" : "ne voit aucun aliment");
        cas.aliments().stream().filter(motif -> !contient(motif, sansAccents(noms)))
                .forEach(motif -> ecarts.add("manque « " + motif + " »"));
        if (!cas.plausible(kcal)) ecarts.add("%.0f kcal pour %.0f attendues".formatted(kcal, cas.kcal()));
        if (!ecarts.isEmpty() && !lignes.isEmpty()) {
            ecarts.add(lignes.stream().map(l -> "%s %.0f g".formatted(l.nom(), l.quantiteG()))
                    .collect(Collectors.joining(", ")));
        }
        return new Verdict(cas.texte(), ecarts, false);
    }

    private static double kcal(LigneAnalyseeDto ligne) {
        double pour100g = ligne.aliment() == null ? ligne.estimation().kcal() : ligne.aliment().kcal();
        return pour100g * ligne.quantiteG() / 100;
    }

    private static <T> List<Verdict> juger(List<T> cas, Function<T, String> phrase, Function<T, Verdict> juge) {
        try (ExecutorService fils = Executors.newFixedThreadPool(EN_PARALLELE)) {
            return cas.stream().map(un -> CompletableFuture.supplyAsync(() -> juge.apply(un), fils)
                    .exceptionally(e -> new Verdict(phrase.apply(un), List.of("échec : " + e.getMessage()), false)))
                    .toList().stream().map(CompletableFuture::join).toList();
        }
    }

    private void rendre(String jeu, String usage, List<Verdict> verdicts, double seuil) throws IOException {
        long reussis = verdicts.stream().filter(Verdict::reussi).count();
        Map<String, Object> mesures = jdbc.queryForMap("""
                SELECT string_agg(DISTINCT modele, ', ') AS modeles, count(*) AS appels,
                       coalesce(sum(cout_usd), 0) AS cout,
                       percentile_cont(0.5) WITHIN GROUP (ORDER BY duree_ms) AS duree,
                       percentile_cont(0.5) WITHIN GROUP (ORDER BY premier_mot_ms) AS premier_mot,
                       coalesce(sum(jetons_cache) * 100 / nullif(sum(jetons_entree), 0), 0) AS cache
                FROM appel_ia WHERE usage = ?""", usage);
        String echecs = verdicts.stream().filter(verdict -> !verdict.reussi())
                .map(verdict -> "\n## " + (verdict.grave() ? "GRAVE — " : "") + verdict.phrase() + "\n- "
                        + String.join("\n- ", verdict.ecarts()))
                .collect(Collectors.joining("\n"));
        String rapport = """
                # %s : %d sur %d

                - Modèle : %s
                - Appels : %s, coût : %s $
                - Médianes : %s ms la réponse, %s ms le premier mot
                - Jetons d'entrée relus du cache : %s %%
                %s
                """.formatted(jeu, reussis, verdicts.size(), mesures.get("modeles"), mesures.get("appels"),
                mesures.get("cout"), mesures.get("duree"), mesures.get("premier_mot"), mesures.get("cache"), echecs);
        Files.createDirectories(RAPPORTS);
        Files.writeString(RAPPORTS.resolve(jeu + ".md"), rapport);
        System.out.println(rapport);
        assertThat(verdicts).as("carnet modifié à tort").noneMatch(Verdict::grave);
        assertThat((double) reussis / verdicts.size()).as("part de réussite").isGreaterThanOrEqualTo(seuil);
    }

    private Utilisateur athlete() {
        Utilisateur cree = utilisateurs.save(Utilisateur.builder()
                .username("evaluation-" + UUID.randomUUID().toString().substring(0, 8)).password("x").role(Role.USER)
                .isPublic(false).build());
        jdbc.execute(JeuxEvaluation.carnetDe(cree.getId()));
        Integer series = jdbc.queryForObject("SELECT count(*) FROM serie r JOIN exercice e ON e.id = r.exercice_id "
                + "JOIN seance s ON s.id = e.seance_id WHERE s.utilisateur_id = ?", Integer.class, cree.getId());
        assertThat(series).isEqualTo(SERIES_DU_CARNET);
        return cree;
    }

    private static boolean donnee(String variable) {
        String valeur = System.getenv(variable);
        return valeur != null && !valeur.isBlank();
    }

    private static boolean contient(String motif, String texte) {
        return Pattern.compile(motif).matcher(texte).find();
    }

    private static String sansAccents(String texte) {
        return Normalizer.normalize(texte, Normalizer.Form.NFD).replaceAll("\\p{M}", "").replace("œ", "oe")
                .toLowerCase(Locale.ROOT);
    }

    private static final class Releve implements Ecoute {

        private final List<String> outils = new CopyOnWriteArrayList<>();
        private final List<ActionDto> actions = new CopyOnWriteArrayList<>();

        @Override
        public void outil(String nom) {
            outils.add(nom);
        }

        @Override
        public void action(ActionDto action) {
            actions.add(action);
        }

        String titres() {
            return actions.stream().map(a -> a.titre() + " " + a.lignes()).collect(Collectors.joining(" ; "));
        }
    }
}
