package com.kronos.chiron.video.service;

import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.model.VideoSerie;
import com.kronos.chiron.video.persistence.VideoSerieRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Set;

@Component
@RequiredArgsConstructor
@Slf4j
public class MenageDesVideos {

    private static final int CONSERVATION_JOURS = 90;
    private static final int ABANDON_JOURS = 7;

    private final VideoSerieRepository videos;
    private final DossierDesVideos dossier;
    private final Clock clock;

    @Scheduled(cron = "0 50 3 * * *")
    public void ranger() {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        LocalDateTime abandon = maintenant.minusDays(ABANDON_JOURS);
        List<VideoSerie> abandonnees = videos.findSansSerieAvant(abandon);
        abandonnees.forEach(this::supprimer);
        List<VideoSerie> inachevees = videos.findByEtatAndCreeLeBefore(EtatVideo.RECEPTION, abandon);
        inachevees.forEach(this::supprimer);
        List<VideoSerie> anciennes = videos.findByEtatAndCreeLeBefore(EtatVideo.PRETE,
                maintenant.minusDays(CONSERVATION_JOURS));
        anciennes.forEach(this::neGarderQueLApercu);
        effacerLesDossiersPerdus();
        log.info("VIDEOS_RANGEES abandonnees={} inachevees={} anciennes={}", abandonnees.size(), inachevees.size(),
                anciennes.size());
    }

    private void supprimer(VideoSerie video) {
        videos.deleteById(video.getId());
        dossier.effacer(video.getId());
    }

    private void neGarderQueLApercu(VideoSerie video) {
        video.setEtat(EtatVideo.EFFACEE);
        videos.save(video);
        dossier.effacerFichier(dossier.video(video.getId()));
    }

    private void effacerLesDossiersPerdus() {
        List<Long> presents = dossier.numeros();
        Set<Long> connus = videos.findTousLesNumeros();
        presents.stream().filter(numero -> !connus.contains(numero)).forEach(dossier::effacer);
    }
}
