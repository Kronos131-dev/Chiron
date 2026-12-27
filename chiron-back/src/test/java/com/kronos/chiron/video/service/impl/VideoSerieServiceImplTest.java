package com.kronos.chiron.video.service.impl;

import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.video.dto.OuvertureVideoDto;
import com.kronos.chiron.video.dto.VideoDto;
import com.kronos.chiron.video.model.Conteneur;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.model.VideoSerie;
import com.kronos.chiron.video.persistence.VideoSerieRepository;
import com.kronos.chiron.video.service.DecoupeVideo;
import com.kronos.chiron.video.service.DossierDesVideos;
import com.kronos.chiron.video.service.LienVideo;
import com.kronos.chiron.video.service.PreparationVideo;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.io.TempDir;
import org.springframework.util.unit.DataSize;
import org.springframework.web.ErrorResponseException;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.InputStream;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.util.Arrays;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class VideoSerieServiceImplTest {

    private static final Long ATHLETE = 7L;
    private static final UUID CLE = UUID.fromString("0f8fad5b-d9cb-469f-a165-70867728950e");
    private static final byte[] VIDEO = "\0\0\0 ftypisom puis les images de la série".getBytes(StandardCharsets.UTF_8);

    @TempDir
    private Path racine;

    private final VideoSerieRepository videos = mock(VideoSerieRepository.class);
    private final ExerciceDefinitionRepository definitions = mock(ExerciceDefinitionRepository.class);
    private final DecoupeVideo decoupe = mock(DecoupeVideo.class);
    private final PreparationVideo preparation = mock(PreparationVideo.class);
    private final LienVideo liens = new LienVideo("https://chiron.test", Clock.systemUTC());

    private DossierDesVideos dossier;
    private VideoSerieServiceImpl service;
    private VideoSerie video;

    @BeforeEach
    void setUp() {
        dossier = new DossierDesVideos(racine.toString(), DataSize.ofBytes(0));
        service = new VideoSerieServiceImpl(videos, definitions, dossier, decoupe, preparation, liens,
                Clock.systemUTC());
        video = VideoSerie.builder().id(3L).utilisateurId(ATHLETE).cle(CLE).etat(EtatVideo.RECEPTION)
                .taille(VIDEO.length).build();
        when(decoupe.disponible()).thenReturn(true);
        when(videos.save(any())).thenAnswer(appel -> {
            VideoSerie gardee = appel.getArgument(0);
            if (gardee.getId() == null) gardee.setId(3L);
            return gardee;
        });
        when(videos.findByUtilisateurIdAndCle(ATHLETE, CLE)).thenReturn(Optional.of(video));
    }

    @Test
    void ouvrir_unknownKey_waitsForTheFirstByte() {
        when(videos.findByUtilisateurIdAndCle(ATHLETE, CLE)).thenReturn(Optional.empty());

        VideoDto ouverte = service.ouvrir(ATHLETE, ouverture(1000));

        assertThat(ouverte.etat()).isEqualTo(EtatVideo.RECEPTION);
        assertThat(ouverte.recus()).isZero();
        assertThat(ouverte.lien()).isNull();
    }

    @Test
    void ouvrir_sameKeyAgain_saysWhereToResume() {
        service.recevoir(ATHLETE, CLE, 0, flux(0, 20));

        assertThat(service.ouvrir(ATHLETE, ouverture(VIDEO.length)).recus()).isEqualTo(20);
        verify(videos, never()).deleteById(any());
    }

    @Test
    void ouvrir_overAHundredMegabytes_isRefused() {
        when(videos.findByUtilisateurIdAndCle(ATHLETE, CLE)).thenReturn(Optional.empty());

        refuse(400, () -> service.ouvrir(ATHLETE, ouverture(VideoSerieServiceImpl.TAILLE_MAX + 1)));

        assertThat(service.ouvrir(ATHLETE, ouverture(VideoSerieServiceImpl.TAILLE_MAX)).id()).isEqualTo(3L);
    }

    @Test
    void ouvrir_diskAlmostFull_isRefusedBeforeWritingAnything() {
        when(videos.findByUtilisateurIdAndCle(ATHLETE, CLE)).thenReturn(Optional.empty());
        DossierDesVideos plein = new DossierDesVideos(racine.toString(), DataSize.ofTerabytes(900));
        VideoSerieServiceImpl serre = new VideoSerieServiceImpl(videos, definitions, plein, decoupe, preparation, liens,
                Clock.systemUTC());

        refuse(503, () -> serre.ouvrir(ATHLETE, ouverture(1000)));

        verify(videos, never()).save(any());
    }

    @Test
    void recevoir_cutConnection_keepsWhatArrivedAndResumesAfterIt() throws IOException {
        InputStream coupee = new InputStream() {
            private int lus;

            @Override
            public int read() throws IOException {
                if (lus == 15) throw new IOException("réseau perdu");
                return VIDEO[lus++];
            }
        };
        refuse(503, () -> service.recevoir(ATHLETE, CLE, 0, coupee));

        long reprise = service.lire(ATHLETE, CLE).recus();
        VideoDto finie = service.recevoir(ATHLETE, CLE, reprise, flux((int) reprise, VIDEO.length));

        assertThat(finie.recus()).isEqualTo(VIDEO.length);
        assertThat(Files.readAllBytes(dossier.envoi(3L))).isEqualTo(VIDEO);
        assertThat(video.getConteneur()).isEqualTo(Conteneur.MP4);
        verify(preparation).preparer(3L);
    }

    @Test
    void recevoir_samePieceTwice_changesNothing() throws IOException {
        service.recevoir(ATHLETE, CLE, 0, flux(0, 20));
        service.recevoir(ATHLETE, CLE, 0, flux(0, 20));

        assertThat(service.lire(ATHLETE, CLE).recus()).isEqualTo(20);
        assertThat(Files.readAllBytes(dossier.envoi(3L))).isEqualTo(Arrays.copyOf(VIDEO, 20));
    }

    @Test
    void recevoir_pieceAfterAHole_isIgnoredAndSaysWhereToResume() {
        service.recevoir(ATHLETE, CLE, 0, flux(0, 14));

        assertThat(service.recevoir(ATHLETE, CLE, 30, flux(30, 35)).recus()).isEqualTo(14);
        assertThat(service.recevoir(ATHLETE, CLE, -1, flux(0, 5)).recus()).isEqualTo(14);
    }

    @Test
    void recevoir_moreThanAnnounced_stopsAtTheAnnouncedSize() {
        video.setTaille(20);

        assertThat(service.recevoir(ATHLETE, CLE, 0, flux(0, VIDEO.length)).recus()).isEqualTo(20);
        assertThat(dossier.recus(3L)).isEqualTo(20);
    }

    @Test
    void recevoir_somethingElseThanAVideo_isRefusedAndErased() {
        byte[] page = "<html><script>alert(1)</script></html>".getBytes(StandardCharsets.UTF_8);
        video.setTaille(page.length);

        refuse(422, () -> service.recevoir(ATHLETE, CLE, 0, new ByteArrayInputStream(page)));

        assertThat(dossier.numeros()).isEmpty();
        verify(videos).deleteById(3L);
        verify(preparation, never()).preparer(anyLong());
    }

    @Test
    void recevoir_afterTheEnd_neverTouchesAReadyVideo() {
        video.setEtat(EtatVideo.PRETE);
        video.setConteneur(Conteneur.MP4);

        VideoDto prete = service.recevoir(ATHLETE, CLE, 0, flux(0, 20));

        assertThat(prete.recus()).isEqualTo(VIDEO.length);
        assertThat(prete.lien()).startsWith("/api/videos/fichier/3?");
        assertThat(dossier.numeros()).isEmpty();
    }

    @Test
    void lire_videoOfAnotherAccount_doesNotExist() {
        refuse(404, () -> service.lire(8L, CLE));
        refuse(404, () -> service.apercu(8L, 3L));
        refuse(404, () -> service.passage(8L, 3L, 0, 2));
        refuse(404, () -> service.lienTemporaire(8L, 3L));
    }

    @Test
    void passage_fileErasedAfterNinetyDays_saysOnlyTheOverviewIsLeft() {
        video.setEtat(EtatVideo.EFFACEE);
        when(videos.findByIdAndUtilisateurId(3L, ATHLETE)).thenReturn(Optional.of(video));

        assertThatThrownBy(() -> service.passage(ATHLETE, 3L, 0, 2)).hasMessageContaining("90 jours");
    }

    @Test
    void fichier_wrongSignature_isForbidden() {
        refuse(403, () -> service.fichier(3L, Long.MAX_VALUE, "abc"));
    }

    @Test
    void supprimer_erasesTheFilesToo() {
        service.recevoir(ATHLETE, CLE, 0, flux(0, 20));

        service.supprimer(ATHLETE, CLE);

        verify(videos).detacher(ATHLETE, CLE);
        verify(videos).delete(video);
        assertThat(dossier.numeros()).isEmpty();
    }

    private static OuvertureVideoDto ouverture(long taille) {
        return new OuvertureVideoDto(CLE, taille, "Squat à la barre", null, 100.0, 5);
    }

    private static InputStream flux(int debut, int fin) {
        return new ByteArrayInputStream(VIDEO, debut, fin - debut);
    }

    private static void refuse(int statut, ThrowingCallable appel) {
        assertThatThrownBy(appel).isInstanceOfSatisfying(ErrorResponseException.class,
                e -> assertThat(e.getStatusCode().value()).isEqualTo(statut));
    }
}
