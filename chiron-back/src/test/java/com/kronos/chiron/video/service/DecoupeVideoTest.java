package com.kronos.chiron.video.service;

import com.kronos.chiron.video.VideoDeTest;
import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.model.Conteneur;
import com.kronos.chiron.video.service.DecoupeVideo.Mesure;
import com.kronos.chiron.video.service.DecoupeVideo.Rythme;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.web.ErrorResponseException;

import javax.imageio.ImageIO;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.assertj.core.api.Assertions.offset;

class DecoupeVideoTest {

    @TempDir
    private static Path dossier;

    private static Path filmee;

    private final DecoupeVideo decoupe = new DecoupeVideo();

    @BeforeAll
    static void filmer() throws Exception {
        filmee = VideoDeTest.debout(dossier, 8);
    }

    @Test
    void recopier_phoneVideo_dropsThePlaceAndKeepsTheOrientation() throws IOException {
        // Given
        Path propre = dossier.resolve("propre");
        assertThat(contenu(filmee)).contains(VideoDeTest.LIEU);

        // When
        decoupe.recopier(filmee, propre, Conteneur.MP4);

        // Then
        assertThat(contenu(propre)).doesNotContain("48.8577").doesNotContain("2.2950");
        Mesure mesure = decoupe.mesurer(propre, Conteneur.MP4, Rythme.EN_FOND);
        assertThat(mesure.portrait()).isTrue();
        assertThat(mesure.dureeMs()).isBetween(7900L, 8200L);
    }

    @Test
    void planches_wholePortraitVideo_spreadsSixteenImagesOverTwoSheets() throws IOException {
        List<PlancheDto> planches = decoupe.planches(filmee, Conteneur.MP4, 0, 8, Rythme.EN_FOND);

        assertThat(planches).hasSize(2);
        assertThat(planches).allSatisfy(p -> assertThat(p.instants()).hasSize(8));
        assertThat(planches.getFirst().instants().getFirst()).isZero();
        assertThat(planches.getLast().instants().getLast()).isCloseTo(7.5, offset(0.05));
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(planches.getFirst().jpeg()));
        assertThat(image.getWidth()).isBetween(1500, 1568);
        assertThat(image.getHeight()).isBetween(1300, 1568);
    }

    @Test
    void planches_oneRepetition_datesTheImagesFromTheStartOfTheVideo() {
        List<PlancheDto> planches = decoupe.planches(filmee, Conteneur.MP4, 3, 2, Rythme.EN_DIRECT);

        List<Double> instants = planches.stream().flatMap(p -> p.instants().stream()).toList();
        assertThat(instants).hasSize(16).isSorted().allSatisfy(t -> assertThat(t).isBetween(3.0, 5.0));
        assertThat(instants.get(1)).isCloseTo(3.13, offset(0.05));
    }

    @Test
    void planches_landscapeWebm_usesAThreeByThreeGrid() throws Exception {
        Path paysage = VideoDeTest.couchee(dossier, 3);

        List<PlancheDto> planches = decoupe.planches(paysage, Conteneur.WEBM, 0, 3, Rythme.EN_FOND);

        assertThat(planches).hasSize(2).allSatisfy(p -> assertThat(p.instants()).hasSize(9));
        BufferedImage image = ImageIO.read(new ByteArrayInputStream(planches.getFirst().jpeg()));
        assertThat(image.getWidth()).isGreaterThan(image.getHeight()).isLessThanOrEqualTo(1568);
    }

    @Test
    void recopier_brokenFile_isUnreadable() throws IOException {
        Path casse = Files.writeString(dossier.resolve("casse"), "    ftypisom et puis plus rien");

        assertThatThrownBy(() -> decoupe.recopier(casse, dossier.resolve("sortie"), Conteneur.MP4))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode().value()).isEqualTo(422));
    }

    // WHY: une liste de lecture dit à ffmpeg quelles adresses ouvrir. Renommée en vidéo, elle lui ferait
    // lire un fichier du serveur ou appeler une machine du réseau interne.
    @Test
    void recopier_playlistDisguisedAsAVideo_isUnreadable() throws IOException {
        Path piege = Files.writeString(dossier.resolve("piege"), """
                #EXTM3U
                #EXTINF:10,
                file://%s
                #EXT-X-ENDLIST
                """.formatted(filmee));

        assertThatThrownBy(() -> decoupe.recopier(piege, dossier.resolve("sortie"), Conteneur.MP4))
                .isInstanceOf(ErrorResponseException.class);
    }

    @ParameterizedTest
    @CsvSource({"1920x1080, , false", "1080x1920, , true", "1920x1080, -90.00, true", "3840x2160, 90.00, true",
            "1920x1080, 180.00, false", "1080x1920, 90.00, false", "720x720, , false"})
    void mesure_readsTheOrientationAsItIsPlayed(String dimensions, String rotation, boolean portrait) {
        String journal = "  Duration: 00:01:02.50, start: 0.000000, bitrate: 17166 kb/s\n"
                + "  Stream #0:0[0x1](und): Video: hevc (Main 10) (hvc1 / 0x31637668), yuv420p10le(tv), " + dimensions
                + " [SAR 1:1 DAR 16:9], 60 fps\n"
                + (rotation == null ? "" : "      Display Matrix: rotation of " + rotation + " degrees\n");

        assertThat(DecoupeVideo.mesure(journal)).isEqualTo(new Mesure(62_500, portrait));
    }

    @Test
    void mesure_stillImage_isUnreadable() {
        assertThatThrownBy(() -> DecoupeVideo.mesure("  Duration: N/A, start: 0\n Stream #0:0: Video: hevc, 10x10"))
                .isInstanceOf(ErrorResponseException.class);
    }

    private static String contenu(Path fichier) throws IOException {
        return Files.readString(fichier, StandardCharsets.ISO_8859_1);
    }
}
