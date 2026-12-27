package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.tools.Resultat.Vue;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.dto.VideoDecriteDto;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.service.VideoSerieService;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.web.ErrorResponseException;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyDouble;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class VideoToolsTest {

    private static final Tour TOUR = Tour.deLAssistant(7L);
    private static final byte[] JPEG = {1, 2, 3};

    @Mock
    private VideoSerieService videos;
    @Mock
    private Bibliotheque bibliotheque;
    @InjectMocks
    private VideoTools outils;

    @Test
    void regarderVideo_noVideo_saysHowToAddOne() {
        when(videos.decrire(7L)).thenReturn(List.of());

        Resultat resultat = outils.regarderVideo(TOUR, null, null, null, null, null);

        assertThat(resultat.texte()).startsWith("Aucune vidéo dans Chiron").contains("icône caméra");
        assertThat(resultat.vue()).isNull();
    }

    @Test
    void regarderVideo_noNumber_showsTheLatestReadyOneAndListsTheOthers() {
        when(videos.decrire(7L)).thenReturn(List.of(video(14, EtatVideo.RECEPTION, "Dips", 60),
                video(12, EtatVideo.PRETE, "Squat", 100), video(9, EtatVideo.EFFACEE, "Rowing", 100)));
        when(videos.apercu(7L, 12L)).thenReturn(List.of(new PlancheDto(JPEG, List.of(0.0, 2.5))));

        Resultat resultat = outils.regarderVideo(TOUR, null, null, null, null, null);
        Vue vue = resultat.vue().get();

        assertThat(resultat.texte()).startsWith("Vidéo #12 Squat, 5 à 100 kg, sam. 2026-12-26, dure 38,4 s")
                .contains("#14 Dips").contains("envoi en cours, 60 %").contains("#9 Rowing").contains("aperçu seul")
                .doesNotContain("http");
        assertThat(vue.legende()).contains("Planche 1, en secondes : 0,00 ; 2,50");
        assertThat(vue.images()).containsExactly(JPEG);
    }

    @Test
    void regarderVideo_oneRepetition_cutsOnlyThatPassage() {
        when(videos.decrire(7L)).thenReturn(List.of(video(12, EtatVideo.PRETE, "Squat", 100)));
        when(videos.passage(7L, 12L, 10, 3)).thenReturn(List.of(new PlancheDto(JPEG, List.of(10.0))));

        Vue vue = outils.regarderVideo(TOUR, 12L, null, 10.0, 13.0, null).vue().get();

        assertThat(vue.legende()).contains("Passage de 10,0 à 13,0 s");
        verify(videos, never()).apercu(any(), any());
    }

    @Test
    void regarderVideo_passageBeyondTheEnd_staysInTheVideoOrSaysItsLength() {
        when(videos.decrire(7L)).thenReturn(List.of(video(12, EtatVideo.PRETE, "Squat", 100)));
        when(videos.passage(any(), any(), anyDouble(), anyDouble())).thenReturn(List.of());

        outils.regarderVideo(TOUR, 12L, null, 36.4, 60.0, null).vue().get();

        verify(videos).passage(7L, 12L, 36.4, 38.4 - 36.4);
        assertThatThrownBy(() -> outils.regarderVideo(TOUR, 12L, null, 50.0, null, null))
                .isInstanceOf(ErrorResponseException.class).hasMessageContaining("38,4 s");
        assertThatThrownBy(() -> outils.regarderVideo(TOUR, 12L, null, 10.0, 5.0, null))
                .isInstanceOf(ErrorResponseException.class);
    }

    @Test
    void regarderVideo_byExercise_matchesTheLibrarySheetOrTheName() {
        ExerciceDefinitionDto fiche = mock(ExerciceDefinitionDto.class);
        when(fiche.id()).thenReturn(40L);
        when(bibliotheque.trouver("squat")).thenReturn(Optional.of(fiche));
        VideoDecriteDto traduite = new VideoDecriteDto(20L, EtatVideo.PRETE, 100, "Barbell back", 40L, null, 5000L,
                LocalDateTime.of(2026, 12, 27, 10, 0));
        when(videos.decrire(7L)).thenReturn(List.of(video(21, EtatVideo.PRETE, "Dips", 100), traduite,
                video(12, EtatVideo.PRETE, "Squat bulgare", 100)));

        assertThat(outils.regarderVideo(TOUR, null, "squat", null, null, null).texte())
                .startsWith("Vidéo #20 Barbell back").contains("#12 Squat bulgare").doesNotContain("Dips");
    }

    @Test
    void regarderVideo_stillArriving_saysSoWithoutImages() {
        when(videos.decrire(7L)).thenReturn(List.of(video(14, EtatVideo.RECEPTION, "Dips", 60)));

        assertThat(outils.regarderVideo(TOUR, 14L, null, null, null, null))
                .satisfies(r -> assertThat(r.texte()).contains("envoi en cours, 60 %"))
                .satisfies(r -> assertThat(r.vue()).isNull());
        assertThat(outils.regarderVideo(TOUR, null, null, null, null, null).texte()).contains("envoi en cours, 60 %");
    }

    @Test
    void regarderVideo_unknownNumber_listsTheKnownOnes() {
        when(videos.decrire(7L)).thenReturn(List.of(video(12, EtatVideo.PRETE, "Squat", 100)));

        assertThatThrownBy(() -> outils.regarderVideo(TOUR, 99L, null, null, null, null))
                .isInstanceOf(ErrorResponseException.class).hasMessageContaining("#99").hasMessageContaining("#12");
    }

    @Test
    void regarderVideo_linkAsked_givesTheTemporaryAddress() {
        when(videos.decrire(7L)).thenReturn(List.of(video(12, EtatVideo.PRETE, "Squat", 100)));
        when(videos.lienTemporaire(7L, 12L)).thenReturn("https://chiron.test/api/videos/fichier/12?expire=1");

        assertThat(outils.regarderVideo(TOUR, null, null, null, null, true).texte())
                .contains("valable une heure : https://chiron.test/api/videos/fichier/12");
    }

    private static VideoDecriteDto video(long id, EtatVideo etat, String exercice, int recuPct) {
        return new VideoDecriteDto(id, etat, recuPct, exercice, null, "5 à 100 kg",
                etat == EtatVideo.RECEPTION ? null : 38_400L, LocalDateTime.of(2026, 12, 26, 18, 0));
    }
}
