package com.kronos.chiron.seance.persistence;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import com.kronos.chiron.nutrition.persistence.ConsommationRepository;
import com.kronos.chiron.salle.model.Salle;
import com.kronos.chiron.salle.persistence.SalleRepository;
import com.kronos.chiron.seance.model.Degressif;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.hibernate.resource.jdbc.spi.StatementInspector;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.DynamicTest;
import org.junit.jupiter.api.TestFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.testcontainers.service.connection.ServiceConnection;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpHeaders;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.web.context.WebApplicationContext;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.function.Function;
import java.util.stream.Collectors;
import java.util.stream.IntStream;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.security.test.web.servlet.setup.SecurityMockMvcConfigurers.springSecurity;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Testcontainers
@SpringBootTest
@ActiveProfiles("schema-it")
class RequetesParEcranTest {

    private static final int PEU = 2;
    private static final int BEAUCOUP = 12;

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void vraiSchemaSousEcoute(DynamicPropertyRegistry registre) {
        registre.add("spring.flyway.enabled", () -> "true");
        registre.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registre.add("spring.jpa.properties.hibernate.session_factory.statement_inspector",
                RequetesDuFil.class::getName);
    }

    @MockitoBean
    private JavaMailSender courrier;

    @Autowired
    private WebApplicationContext application;
    @Autowired
    private JwtService jetons;
    @Autowired
    private UtilisateurRepository utilisateurs;
    @Autowired
    private SeanceRepository seances;
    @Autowired
    private SalleRepository salles;
    @Autowired
    private ExerciceDefinitionRepository definitions;
    @Autowired
    private AlimentRepository aliments;
    @Autowired
    private ConsommationRepository consommations;

    private MockMvc mvc;
    private Utilisateur athlete;
    private List<ExerciceDefinition> catalogue;
    private List<Aliment> table;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.webAppContextSetup(application).apply(springSecurity()).build();
        athlete = compte("athlete");
        catalogue = definitions.findAll(PageRequest.of(0, BEAUCOUP + 1)).getContent();
        table = aliments.findAll(PageRequest.of(0, BEAUCOUP)).getContent();
    }

    @TestFactory
    Stream<DynamicTest> ecran_plusDeDonnees_memeNombreDeRequetes() throws Exception {
        // Given
        LocalDate aujourdhui = LocalDate.now();
        List<String> ecrans = List.of(
                "/api/programmes?username=" + athlete.getUsername(),
                "/api/programmes/propositions",
                "/api/salles",
                "/api/journal/mois",
                "/api/journal/historique",
                "/api/stats/semaine",
                "/api/stats/bilan-hebdo",
                "/api/stats/overview",
                "/api/stats/recuperation",
                "/api/stats/volume?weeks=12",
                "/api/stats/muscles?days=60",
                "/api/stats/exercises",
                "/api/stats/exercises/progress?nom=" + catalogue.getFirst().getNomFr(),
                "/api/stats/nutrition?days=60",
                "/api/performance/" + athlete.getUsername(),
                "/api/agora/participants",
                "/api/profile/" + athlete.getUsername(),
                "/api/profile/search?query=athlete",
                "/api/nutrition/journees/" + aujourdhui,
                "/api/nutrition/bilans?debut=" + aujourdhui.minusDays(30) + "&fin=" + aujourdhui,
                "/api/nutrition/aliments/recents?moment=DEJEUNER");
        remplir(0, PEU);
        Map<String, List<String>> avant = mesurer(ecrans);

        // When
        remplir(PEU, BEAUCOUP);
        Map<String, List<String>> apres = mesurer(ecrans);

        // Then
        return ecrans.stream().map(ecran -> DynamicTest.dynamicTest(ecran, () -> assertThat(apres.get(ecran))
                .as("%s : %d requêtes pour %d séances, %d pour %d. Les plus répétées :%n%s", ecran,
                        avant.get(ecran).size(), PEU, apres.get(ecran).size(), BEAUCOUP, repetees(apres.get(ecran)))
                .isNotEmpty()
                .hasSizeLessThanOrEqualTo(avant.get(ecran).size())));
    }

    private Map<String, List<String>> mesurer(List<String> ecrans) throws Exception {
        for (String ecran : ecrans)
            requetes(ecran);
        Map<String, List<String>> mesures = new LinkedHashMap<>();
        for (String ecran : ecrans)
            mesures.put(ecran, requetes(ecran));
        return mesures;
    }

    private List<String> requetes(String ecran) throws Exception {
        RequetesDuFil.oublier();
        mvc.perform(get(ecran).header(HttpHeaders.AUTHORIZATION, "Bearer " + jetons.generateToken(athlete)))
                .andExpect(status().isOk());
        return RequetesDuFil.relever();
    }

    private static String repetees(List<String> requetes) {
        return requetes.stream().collect(Collectors.groupingBy(Function.identity(), Collectors.counting()))
                .entrySet().stream().sorted(Map.Entry.<String, Long>comparingByValue().reversed()).limit(3)
                .map(requete -> requete.getValue() + " fois : " + requete.getKey())
                .collect(Collectors.joining("\n"));
    }

    private void remplir(int debut, int fin) {
        for (int rang = debut; rang < fin; rang++) {
            Salle salle = Salle.builder().utilisateur(athlete).nom("Salle " + rang).creeLe(LocalDateTime.now()).build();
            salle.ranger(catalogue.get(rang).getId(), "siège " + rang);
            salles.save(salle);
            seances.save(seance("Séance " + rang, true, rang));
            seances.save(seance("Programme " + rang, false, rang));
            compte("athlete-voisin");
            consommations.save(Consommation.builder().utilisateur(athlete).jour(LocalDate.now())
                    .moment(MomentRepas.DEJEUNER).aliment(table.get(rang)).quantiteG(100).creeLe(LocalDateTime.now())
                    .build());
        }
    }

    private Seance seance(String titre, boolean historique, int rang) {
        LocalDateTime debut = LocalDateTime.now().minusHours(2).minusMinutes(rang);
        Seance seance = Seance.builder().titre(titre).historique(historique).utilisateur(athlete).displayOrder(rang)
                .startTime(debut).endTime(debut.plusHours(1)).build();
        seance.addExercice(exercice(catalogue.getFirst(), 0, debut));
        seance.addExercice(exercice(catalogue.get(rang + 1), 1, debut));
        return seance;
    }

    private static Exercice exercice(ExerciceDefinition definition, int ordre, LocalDateTime debut) {
        Exercice exercice = Exercice.builder().nom(definition.getNomFr()).definition(definition).displayOrder(ordre)
                .startTime(debut).build();
        IntStream.range(0, 3).forEach(numero -> {
            Serie serie = Serie.builder().poids(50 + numero).nombreReps(8).build();
            serie.addDegressif(Degressif.builder().poids(40).nombreReps(6).build());
            exercice.addSerie(serie);
        });
        return exercice;
    }

    private Utilisateur compte(String nom) {
        return utilisateurs.save(Utilisateur.builder()
                .username(nom + "-" + UUID.randomUUID().toString().substring(0, 8))
                .password("x").role(Role.USER).isPublic(true).build());
    }

    public static class RequetesDuFil implements StatementInspector {

        private static final ThreadLocal<List<String>> VUES = ThreadLocal.withInitial(ArrayList::new);

        static void oublier() {
            VUES.get().clear();
        }

        static List<String> relever() {
            return List.copyOf(VUES.get());
        }

        @Override
        public String inspect(String requete) {
            VUES.get().add(requete);
            return requete;
        }
    }
}
