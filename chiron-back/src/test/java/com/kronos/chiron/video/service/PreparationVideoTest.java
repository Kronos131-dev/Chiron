package com.kronos.chiron.video.service;

import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.model.Conteneur;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.model.VideoSerie;
import com.kronos.chiron.video.persistence.VideoSerieRepository;
import com.kronos.chiron.video.service.DecoupeVideo.Mesure;
import com.kronos.chiron.video.service.DecoupeVideo.Rythme;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.api.io.TempDir;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.util.unit.DataSize;
import org.springframework.web.ErrorResponseException;

import java.io.ByteArrayInputStream;
import java.nio.file.Path;
import java.util.List;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;
import static com.kronos.chiron.core.exceptions.ErrorFactory.unprocessableEntity;
import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PreparationVideoTest {

    @TempDir
    private Path racine;
    @Mock
    private VideoSerieRepository videos;
    @Mock
    private DecoupeVideo decoupe;

    private DossierDesVideos dossier;
    private PreparationVideo preparation;
    private VideoSerie video;

    @BeforeEach
    void setUp() {
        dossier = new DossierDesVideos(racine.toString(), DataSize.ofBytes(0));
        preparation = new PreparationVideo(videos, dossier, decoupe);
        video = VideoSerie.builder().id(3L).etat(EtatVideo.RECEPTION).conteneur(Conteneur.MP4).taille(4).build();
        when(videos.findById(3L)).thenReturn(Optional.of(video));
        dossier.ecrire(3L, 0, 4, new ByteArrayInputStream(new byte[4]));
    }

    @Test
    void preparer_receivedVideo_keepsItsOverviewAndDropsTheRawFile() {
        when(decoupe.mesurer(any(), any(), any())).thenReturn(new Mesure(8000, true));
        when(decoupe.planches(dossier.video(3L), Conteneur.MP4, 0, 8, Rythme.EN_FOND))
                .thenReturn(List.of(new PlancheDto(new byte[]{1, 2}, List.of(0.0, 0.5))));

        preparation.preparer(3L);

        assertThat(video.getEtat()).isEqualTo(EtatVideo.PRETE);
        assertThat(video.getDureeMs()).isEqualTo(8000);
        assertThat(dossier.envoi(3L)).doesNotExist();
        assertThat(dossier.lireApercu(3L)).singleElement()
                .satisfies(p -> assertThat(p.instants()).containsExactly(0.0, 0.5));
    }

    @Test
    void preparer_unreadableVideo_saysSoAndErasesIt() {
        doThrow(unprocessableEntity("illisible")).when(decoupe).recopier(any(), any(), any());

        preparation.preparer(3L);

        assertThat(video.getEtat()).isEqualTo(EtatVideo.ILLISIBLE);
        assertThat(dossier.numeros()).isEmpty();
    }

    @Test
    void preparer_serverTooBusy_leavesTheVideoToBePreparedLater() {
        doThrow(serviceUnavailable("occupé")).when(decoupe).recopier(any(), any(), any());

        assertThatThrownBy(() -> preparation.preparer(3L)).isInstanceOf(ErrorResponseException.class);

        assertThat(video.getEtat()).isEqualTo(EtatVideo.RECEPTION);
        assertThat(dossier.recus(3L)).isEqualTo(4);
    }

    @Test
    void preparer_videoDeletedMeanwhile_leavesNothingBehind() {
        when(videos.findById(3L)).thenReturn(Optional.of(video), Optional.empty());
        when(decoupe.mesurer(any(), any(), any())).thenReturn(new Mesure(8000, true));
        when(decoupe.planches(any(), any(), anyDouble(),
                anyDouble(), any()))
                .thenReturn(List.of(new PlancheDto(new byte[]{1}, List.of(0.0))));

        preparation.preparer(3L);

        assertThat(dossier.numeros()).isEmpty();
        verify(videos, never()).save(any());
    }
}
