package com.kronos.chiron.video.service;

import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.model.Conteneur;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.model.VideoSerie;
import com.kronos.chiron.video.persistence.VideoSerieRepository;
import com.kronos.chiron.video.service.DecoupeVideo.Mesure;
import com.kronos.chiron.video.service.DecoupeVideo.Rythme;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.HttpStatus;
import org.springframework.scheduling.annotation.Async;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;

import java.nio.file.Path;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;

@Component
@RequiredArgsConstructor
@Slf4j
public class PreparationVideo {

    private static final double MILLISECONDES = 1000.0;

    private final Set<Long> enCours = ConcurrentHashMap.newKeySet();
    private final VideoSerieRepository videos;
    private final DossierDesVideos dossier;
    private final DecoupeVideo decoupe;

    @Async
    public void preparer(Long numero) {
        if (!enCours.add(numero)) return;
        try {
            videos.findById(numero).filter(video -> video.getEtat() == EtatVideo.RECEPTION).ifPresent(this::traiter);
        } finally {
            enCours.remove(numero);
        }
    }

    private void traiter(VideoSerie video) {
        Long numero = video.getId();
        try {
            Mesure mesure = decouper(numero, video.getConteneur());
            conclure(numero, EtatVideo.PRETE, mesure.dureeMs());
            dossier.effacerFichier(dossier.envoi(numero));
            log.info("VIDEO_PRETE numero={} duree_ms={}", numero, mesure.dureeMs());
        } catch (ErrorResponseException e) {
            if (e.getStatusCode().value() != HttpStatus.UNPROCESSABLE_ENTITY.value()) throw e;
            log.warn("VIDEO_ILLISIBLE numero={}", numero);
            conclure(numero, EtatVideo.ILLISIBLE, null);
            dossier.effacer(numero);
        }
    }

    private Mesure decouper(Long numero, Conteneur conteneur) {
        Path propre = dossier.video(numero);
        decoupe.recopier(dossier.envoi(numero), propre, conteneur);
        Mesure mesure = decoupe.mesurer(propre, conteneur, Rythme.EN_FOND);
        List<PlancheDto> apercu = decoupe.planches(propre, conteneur, 0, mesure.dureeMs() / MILLISECONDES,
                Rythme.EN_FOND);
        dossier.garderApercu(numero, apercu);
        return mesure;
    }

    private void conclure(Long numero, EtatVideo etat, Long dureeMs) {
        Optional<VideoSerie> toujoursLa = videos.findById(numero);
        if (toujoursLa.isEmpty()) {
            dossier.effacer(numero);
            return;
        }
        VideoSerie video = toujoursLa.get();
        video.setEtat(etat);
        video.setDureeMs(dureeMs);
        videos.save(video);
    }
}
