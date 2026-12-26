package com.kronos.chiron.salle.persistence;

import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.salle.dto.MesSallesDto;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import com.kronos.chiron.stats.dto.BilanHebdoDto;
import com.kronos.chiron.stats.dto.ExerciseProgressPointDto;
import com.kronos.chiron.stats.service.BilanHebdoService;
import com.kronos.chiron.stats.service.StatsService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.utilisateur.service.ProfileService;
import org.junit.jupiter.api.BeforeEach;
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
import org.springframework.web.ErrorResponseException;
import org.testcontainers.containers.PostgreSQLContainer;
import org.testcontainers.junit.jupiter.Container;
import org.testcontainers.junit.jupiter.Testcontainers;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
@SpringBootTest
@ActiveProfiles("schema-it")
class SallesPersistenceTest {

    private static final LocalDateTime CE_SOIR = LocalDateTime.now().minusHours(2);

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
    private SalleService salles;
    @Autowired
    private ProgrammeService programmes;
    @Autowired
    private PassagePrecedentService passages;
    @Autowired
    private BilanHebdoService bilans;
    @Autowired
    private StatsService stats;
    @Autowired
    private ProfileService profils;
    @Autowired
    private UtilisateurRepository utilisateurs;
    @Autowired
    private JdbcTemplate jdbc;

    private String athlete;
    private Long poulie;
    private Long barre;
    private Long poidsDuCorps;
    private Long courseDehors;

    @BeforeEach
    void setUp() {
        athlete = compte();
        poulie = definition("type_equipement = 'POULIE'");
        barre = definition("type_equipement = 'BARRE'");
        poidsDuCorps = definition("type_equipement = 'POIDS_DU_CORPS'");
        courseDehors = definition("cardio_type = 'COURSE_EXTERIEUR'");
    }

    @Test
    void sauvegarder_dansUneSalle_laCompleteEtLaCompte() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();

        Long seance = seance(CE_SOIR, salle, exercice(poulie, 60), exercice(barre, 80), exercice(poidsDuCorps, 0));

        SalleDto lue = lire(salle);
        assertThat(salleDe(seance)).isEqualTo(salle);
        assertThat(lue.exercices()).extracting(SalleExerciceDto::definitionId).containsExactlyInAnyOrder(poulie,
                barre);
        assertThat(lue.seances()).isEqualTo(1);
        assertThat(lue.derniereFois()).isEqualToIgnoringNanos(CE_SOIR);
    }

    @Test
    void sauvegarder_exerciceDejaRange_gardeSonRepere() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();
        salles.ranger(athlete, salle, List.of(new SalleExerciceDto(poulie, "siège 4")));

        seance(CE_SOIR, salle, exercice(poulie, 60));

        assertThat(lire(salle).exercices()).containsExactly(new SalleExerciceDto(poulie, "siège 4"));
    }

    @Test
    void sauvegarder_salleDUnAutre_enregistreLaSeanceSansSalle() {
        Long ailleurs = salles.creer(compte(), "Chez quelqu'un d'autre").id();

        assertThat(salleDe(seance(CE_SOIR, ailleurs, exercice(poulie, 60)))).isNull();
    }

    @Test
    void sauvegarder_depuisUneAppliSansSalles_neDetachePasLaSeance() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();
        Long seance = seance(CE_SOIR, salle, exercice(poulie, 60));

        programmes.sauvegarderProgramme(athlete, dto(seance, CE_SOIR, null, exercice(poulie, 65)));

        assertThat(salleDe(seance)).isEqualTo(salle);
    }

    @Test
    void situer_corrigeLaSalleOuLaRetire() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();
        Long seance = seance(CE_SOIR, null, exercice(poulie, 60));

        salles.situer(athlete, seance, salle);
        assertThat(salleDe(seance)).isEqualTo(salle);
        assertThat(lire(salle).exercices()).hasSize(1);

        salles.situer(athlete, seance, null);
        assertThat(salleDe(seance)).isNull();
    }

    @Test
    void situer_laSeanceDUnAutre_estIntrouvable() {
        Long seance = seance(CE_SOIR, null, exercice(poulie, 60));
        String voisin = compte();
        Long salle = salles.creer(voisin, "Basic-Fit").id();

        assertThatThrownBy(() -> salles.situer(voisin, seance, salle)).isInstanceOf(ErrorResponseException.class);
        assertThat(salleDe(seance)).isNull();
    }

    @Test
    void rattacher_reprendLesAnciennesSeancesSaufLesSortiesDehors() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();
        Long poulieSansSalle = seance(CE_SOIR.minusDays(3), null, exercice(poulie, 60));
        Long dehors = seance(CE_SOIR.minusDays(2), null, exercice(courseDehors, 0));
        Long programme = programmes.sauvegarderProgramme(athlete,
                new SeanceDto(null, "Push", null, null, null, 1, false, null, List.of(exercice(barre, 80)))).getId();
        assertThat(salles.lire(athlete).seancesSansSalle()).isEqualTo(1);

        SalleDto rattachee = salles.rattacherLesAnciennesSeances(athlete, salle);

        assertThat(rattachee.seances()).isEqualTo(1);
        assertThat(rattachee.exercices()).extracting(SalleExerciceDto::definitionId).containsExactly(poulie);
        assertThat(salleDe(poulieSansSalle)).isEqualTo(salle);
        assertThat(salleDe(dehors)).isNull();
        assertThat(salleDe(programme)).isNull();
        assertThat(salles.lire(athlete).seancesSansSalle()).isZero();
    }

    @Test
    void dernierPassage_deuxSalles_rendLesChargesDeChacune() {
        Long basic = salles.creer(athlete, "Basic-Fit").id();
        Long autre = salles.creer(athlete, "Salle du bureau").id();
        seance(CE_SOIR.minusMonths(2), autre, exercice(poulie, 45));
        seance(CE_SOIR.minusDays(4), basic, exercice(poulie, 80));
        seance(CE_SOIR, basic, exercice(poulie, 70));

        PassagePrecedentDto passage = passages.dernierPassage(athlete, poulie).orElseThrow();

        assertThat(passage.dans(basic).orElseThrow().exercice().series().getFirst().poids()).isEqualTo(70);
        assertThat(passage.dans(autre).orElseThrow().chargeMax()).isEqualTo(45);
        assertThat(passage.mieux().poids()).isEqualTo(80);
        assertThat(passage.mieux().salleId()).isEqualTo(basic);
    }

    @Test
    void bilanEtCourbe_deuxSalles_jugentLaMachineSurPlaceEtLaBarrePartout() {
        Long basic = salles.creer(athlete, "Basic-Fit").id();
        Long bureau = salles.creer(athlete, "Bureau").id();
        seance(CE_SOIR.minusWeeks(3), basic, exercice(poulie, 70), exercice(barre, 100));
        seance(CE_SOIR.minusWeeks(2), bureau, exercice(poulie, 45));
        seance(CE_SOIR, bureau, exercice(poulie, 50), exercice(barre, 90));
        Utilisateur moi = utilisateurs.findByUsername(athlete).orElseThrow();

        assertThat(bilans.semaines(moi, CE_SOIR.toLocalDate(), 1).getFirst().entrainement().records())
                .extracting(BilanHebdoDto.Record::poids).containsExactly(50.0);
        assertThat(stats.getExerciseProgress(athlete, "Exercice " + poulie))
                .extracting(ExerciseProgressPointDto::salleId).containsExactly(basic, bureau, bureau);
        assertThat(stats.getExerciseProgress(athlete, "Exercice " + barre))
                .extracting(ExerciseProgressPointDto::salleId).containsOnlyNulls();
    }

    @Test
    void lire_metLaDerniereSalleFrequenteeEnTete() {
        Long ancienne = salles.creer(athlete, "Ancienne").id();
        Long habituelle = salles.creer(athlete, "Habituelle").id();
        Long jamaisVue = salles.creer(athlete, "Jamais vue").id();
        seance(CE_SOIR.minusMonths(3), ancienne, exercice(poulie, 60));
        seance(CE_SOIR, habituelle, exercice(poulie, 60));

        assertThat(salles.lire(athlete).salles()).extracting(SalleDto::id).containsExactly(habituelle, ancienne,
                jamaisVue);
    }

    @Test
    void lire_uneVisiteAilleurs_neChangePasLaSalleHabituelle() {
        Long chezMoi = salles.creer(athlete, "Chez moi").id();
        Long voyage = salles.creer(athlete, "Voyage").id();
        assertThat(salles.lire(athlete).habituelle()).isNull();

        seance(CE_SOIR.minusDays(6), chezMoi, exercice(poulie, 60));
        seance(CE_SOIR.minusDays(4), chezMoi, exercice(poulie, 60));
        seance(CE_SOIR.minusDays(2), voyage, exercice(poulie, 60));
        assertThat(salles.lire(athlete).habituelle()).isEqualTo(chezMoi);

        seance(CE_SOIR, voyage, exercice(poulie, 60));
        assertThat(salles.lire(athlete).habituelle()).isEqualTo(voyage);
    }

    @Test
    void creer_memeNomAuxAccentsPres_estRefuse() {
        salles.creer(athlete, "Salle d'été");

        assertThatThrownBy(() -> salles.creer(athlete, " salle D'ETE ")).isInstanceOf(ErrorResponseException.class)
                .hasMessageContaining("409");
        assertThat(salles.creer(compte(), "Salle d'été").id()).isNotNull();
    }

    @Test
    void supprimer_gardeLesSeances() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();
        Long seance = seance(CE_SOIR, salle, exercice(poulie, 60));

        salles.supprimer(athlete, salle);

        assertThat(salles.lire(athlete)).isEqualTo(new MesSallesDto(List.of(), 1, null));
        assertThat(salleDe(seance)).isNull();
    }

    @Test
    void uneSalleDUnAutre_neSeLitNiNeSeModifie() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();
        String voisin = compte();

        assertThat(salles.lire(voisin).salles()).isEmpty();
        assertThatThrownBy(() -> salles.supprimer(voisin, salle)).isInstanceOf(ErrorResponseException.class);
        assertThatThrownBy(() -> salles.renommer(voisin, salle, "À moi")).isInstanceOf(ErrorResponseException.class);
        assertThatThrownBy(() -> salles.rattacherLesAnciennesSeances(voisin, salle))
                .isInstanceOf(ErrorResponseException.class);
        assertThat(lire(salle).nom()).isEqualTo("Basic-Fit");
    }

    @Test
    void supprimerLeCompte_emporteSesSalles() {
        Long salle = salles.creer(athlete, "Basic-Fit").id();
        seance(CE_SOIR, salle, exercice(poulie, 60));

        profils.deleteProfile(athlete, athlete);

        assertThat(jdbc.queryForObject("SELECT count(*) FROM salle WHERE id = ?", Integer.class, salle)).isZero();
        assertThat(jdbc.queryForObject("SELECT count(*) FROM salle_exercice WHERE salle_id = ?", Integer.class,
                salle)).isZero();
    }

    private SalleDto lire(Long salle) {
        return salles.lire(athlete).salles().stream().filter(s -> s.id().equals(salle)).findFirst().orElseThrow();
    }

    private Long salleDe(Long seance) {
        return jdbc.queryForObject("SELECT salle_id FROM seance WHERE id = ?", Long.class, seance);
    }

    private Long definition(String critere) {
        return jdbc.queryForObject("SELECT min(id) FROM exercice_definition WHERE " + critere, Long.class);
    }

    private Long seance(LocalDateTime debut, Long salle, ExerciceDto... exercices) {
        return programmes.sauvegarderProgramme(athlete, dto(null, debut, salle, exercices)).getId();
    }

    private static SeanceDto dto(Long id, LocalDateTime debut, Long salle, ExerciceDto... exercices) {
        return new SeanceDto(id, "Séance", null, debut, debut.plusHours(1), 1, true, null, List.of(exercices), null,
                null, null, salle, null);
    }

    private static ExerciceDto exercice(Long definitionId, double poids) {
        return new ExerciceDto(null, "Exercice " + definitionId, null, definitionId,
                List.of(new SerieDto(poids, 10, null, null, null, null, null, null, null, null)), null, null,
                null, null, false, null);
    }

    private String compte() {
        return utilisateurs.save(Utilisateur.builder().username("athlete-" + UUID.randomUUID().toString()
                .substring(0, 8)).password("x").role(Role.USER).isPublic(false).build()).getUsername();
    }
}
