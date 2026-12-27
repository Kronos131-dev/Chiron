package com.kronos.chiron.video.persistence;

import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.CatalogueOutils.Issue;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.service.JournalService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.utilisateur.service.ProfileService;
import com.kronos.chiron.video.VideoDeTest;
import com.kronos.chiron.video.dto.OuvertureVideoDto;
import com.kronos.chiron.video.dto.VideoDto;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.service.DossierDesVideos;
import com.kronos.chiron.video.service.MenageDesVideos;
import com.kronos.chiron.video.service.VideoSerieService;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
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

import java.io.ByteArrayInputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.time.Instant;
import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

@Testcontainers
@SpringBootTest
@ActiveProfiles("schema-it")
class VideoSeriePersistenceTest {

    private static final int MORCEAU = 50_000;

    @TempDir
    private static Path dossier;

    private static byte[] filmee;

    @Container
    @ServiceConnection
    static final PostgreSQLContainer<?> POSTGRES = new PostgreSQLContainer<>("postgres:16-alpine");

    @DynamicPropertySource
    static void vraiSchema(DynamicPropertyRegistry registre) {
        registre.add("spring.flyway.enabled", () -> "true");
        registre.add("spring.jpa.hibernate.ddl-auto", () -> "validate");
        registre.add("chiron.videos-dir", () -> dossier.resolve("videos").toString());
    }

    @MockitoBean
    private JavaMailSender courrier;

    @Autowired
    private VideoSerieService videos;
    @Autowired
    private DossierDesVideos fichiers;
    @Autowired
    private MenageDesVideos menage;
    @Autowired
    private ProgrammeService programmes;
    @Autowired
    private JournalService journal;
    @Autowired
    private ProfileService profils;
    @Autowired
    private CatalogueOutils catalogue;
    @Autowired
    private UtilisateurRepository utilisateurs;
    @Autowired
    private JdbcTemplate jdbc;

    private Utilisateur athlete;

    @BeforeAll
    static void filmer() throws Exception {
        filmee = Files.readAllBytes(VideoDeTest.debout(dossier, 4));
    }

    @BeforeEach
    void setUp() {
        athlete = compte();
    }

    @Test
    void regarderVideo_filmedSet_isShownWithItsRealLoadOnceTheSessionIsSaved() throws Exception {
        // Given
        UUID cle = UUID.randomUUID();
        VideoDto prete = envoyer(cle);
        assertThat(regarder("{}").texte()).startsWith("Vidéo #" + prete.id() + " Squat, 5 à 100 kg");

        // When
        enregistrer(true, serie(100, null), serie(110, cle));
        Issue issue = regarder("{\"exercice\": \"squat\"}");

        // Then
        assertThat(issue.erreur()).as(issue.texte()).isFalse();
        assertThat(issue.texte()).startsWith("Vidéo #" + prete.id() + " Squat, 5 à 110 kg").contains("Planche 2");
        assertThat(issue.images()).hasSize(2).allSatisfy(jpeg -> assertThat(jpeg).startsWith(0xFF, 0xD8));
        Issue passage = regarder("{\"video\": " + prete.id() + ", \"depuis\": 1, \"jusquA\": 2.5}");
        assertThat(passage.texte()).contains("Passage de 1,0 à 2,5 s").contains("Planche 1, en secondes : 1,00");
        assertThat(passage.images()).hasSize(2);
    }

    @Test
    void regarderVideo_emptyAccountOrSomebodyElses_showsNothing() throws Exception {
        Long numero = envoyer(UUID.randomUUID()).id();
        athlete = compte();

        assertThat(regarder("{}").texte()).startsWith("Aucune vidéo");
        assertThat(regarder("{\"video\": " + numero + "}").erreur()).isTrue();
    }

    @Test
    void sauvegarderProgramme_reusableSession_neverCarriesAVideo() {
        UUID cle = UUID.randomUUID();

        enregistrer(false, serie(100, cle));

        assertThat(clesDesSeries()).containsExactly((UUID) null);
    }

    @Test
    void rattacherVideo_firstSetOfThree_keepsTheOrderOfTheSets() {
        // Given
        Long seance = enregistrer(true, serie(100, null), serie(110, null), serie(120, null));
        List<SerieDto> series = series();
        UUID cle = UUID.randomUUID();

        // When
        journal.rattacherVideo(athlete.getUsername(), series.getFirst().id(), cle);

        // Then
        assertThat(seance).isNotNull();
        assertThat(series()).extracting(SerieDto::poids).containsExactly(100.0, 110.0, 120.0);
        assertThat(series()).extracting(SerieDto::videoCle).containsExactly(cle, null, null);
        assertThatThrownBy(() -> journal.rattacherVideo(compte().getUsername(), series.getFirst().id(), cle))
                .isInstanceOf(ErrorResponseException.class);
    }

    @Test
    void supprimer_video_freesItsSetAndErasesItsFiles() throws Exception {
        UUID cle = UUID.randomUUID();
        Long numero = envoyer(cle).id();
        enregistrer(true, serie(100, cle));

        videos.supprimer(athlete.getId(), cle);

        assertThat(clesDesSeries()).containsExactly((UUID) null);
        assertThat(fichiers.numeros()).doesNotContain(numero);
    }

    @Test
    void ranger_afterNinetyDays_keepsOnlyTheOverview() throws Exception {
        UUID cle = UUID.randomUUID();
        Long numero = envoyer(cle).id();
        enregistrer(true, serie(100, cle));
        vieillir(numero, 91);

        menage.ranger();

        assertThat(videos.lire(athlete.getId(), cle).etat()).isEqualTo(EtatVideo.EFFACEE);
        assertThat(fichiers.video(numero)).doesNotExist();
        assertThat(regarder("{}").images()).hasSize(2);
        assertThat(regarder("{\"depuis\": 1}").texte()).contains("90 jours");
    }

    @Test
    void ranger_afterAWeek_dropsWhatBelongsToNoSet() throws Exception {
        UUID attachee = UUID.randomUUID();
        Long gardee = envoyer(attachee).id();
        enregistrer(true, serie(100, attachee));
        Long perdue = envoyer(UUID.randomUUID()).id();
        Long recente = envoyer(UUID.randomUUID()).id();
        vieillir(gardee, 8);
        vieillir(perdue, 8);
        Files.createDirectories(fichiers.video(999_999L).getParent());

        menage.ranger();

        assertThat(fichiers.numeros()).contains(gardee, recente).doesNotContain(perdue, 999_999L);
        assertThat(jdbc.queryForList("SELECT id FROM video_serie WHERE utilisateur_id = ?", Long.class,
                athlete.getId())).containsExactlyInAnyOrder(gardee, recente);
    }

    @Test
    void deleteProfile_erasesTheVideosAtOnce() throws Exception {
        Long numero = envoyer(UUID.randomUUID()).id();

        profils.deleteProfile(athlete.getUsername(), athlete.getUsername());

        assertThat(fichiers.numeros()).doesNotContain(numero);
        assertThat(jdbc.queryForObject("SELECT count(*) FROM video_serie WHERE id = ?", Integer.class, numero))
                .isZero();
    }

    private VideoDto envoyer(UUID cle) throws InterruptedException {
        VideoDto video = videos.ouvrir(athlete.getId(),
                new OuvertureVideoDto(cle, filmee.length, "Squat", null, 100.0, 5));
        while (video.recus() < filmee.length) {
            int debut = (int) video.recus();
            video = videos.recevoir(athlete.getId(), cle, debut,
                    new ByteArrayInputStream(filmee, debut, Math.min(MORCEAU, filmee.length - debut)));
        }
        Instant limite = Instant.now().plus(Duration.ofSeconds(40));
        while (video.etat() == EtatVideo.RECEPTION && Instant.now().isBefore(limite)) {
            Thread.sleep(200);
            video = videos.lire(athlete.getId(), cle);
        }
        assertThat(video.etat()).isEqualTo(EtatVideo.PRETE);
        return video;
    }

    private Issue regarder(String arguments) {
        return catalogue.executer("regarderVideo", arguments, Tour.deLAssistant(athlete.getId()));
    }

    private Long enregistrer(boolean historique, SerieDto... series) {
        LocalDateTime debut = LocalDateTime.now().minusHours(1);
        return programmes.sauvegarderProgramme(athlete.getUsername(), new SeanceDto(null, "Jambes", null, debut, debut
                .plusMinutes(50), 1, historique, null,
                List.of(new ExerciceDto(null, "Squat", null, null, List.of(series), null, null, null, null, false,
                        null))))
                .getId();
    }

    private static SerieDto serie(double poids, UUID cle) {
        return new SerieDto(null, poids, 5, null, List.of(), null, null, null, null, null, null, cle);
    }

    private List<SerieDto> series() {
        return journal.getHistorique(athlete.getUsername()).getFirst().exercices().getFirst().series();
    }

    private List<UUID> clesDesSeries() {
        return jdbc.queryForList(
                "SELECT r.video_cle FROM serie r JOIN exercice e ON e.id = r.exercice_id JOIN seance s "
                        + "ON s.id = e.seance_id WHERE s.utilisateur_id = ? ORDER BY r.id",
                UUID.class, athlete.getId());
    }

    private void vieillir(Long numero, int jours) {
        jdbc.update("UPDATE video_serie SET cree_le = cree_le - make_interval(days => ?) WHERE id = ?", jours, numero);
    }

    private Utilisateur compte() {
        return utilisateurs
                .save(Utilisateur.builder().username("filmeur-" + UUID.randomUUID().toString().substring(0, 8))
                        .password("x").role(Role.USER).isPublic(false).build());
    }
}
