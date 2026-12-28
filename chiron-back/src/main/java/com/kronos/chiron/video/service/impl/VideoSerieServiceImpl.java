package com.kronos.chiron.video.service.impl;

import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.video.dto.EchecEnvoiVideoDto;
import com.kronos.chiron.video.dto.FichierVideoDto;
import com.kronos.chiron.video.dto.OuvertureVideoDto;
import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.dto.VideoDecriteDto;
import com.kronos.chiron.video.dto.VideoDto;
import com.kronos.chiron.video.model.Conteneur;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.model.VideoSerie;
import com.kronos.chiron.video.persistence.VideoSerieRepository;
import com.kronos.chiron.video.service.DecoupeVideo;
import com.kronos.chiron.video.service.DecoupeVideo.Rythme;
import com.kronos.chiron.video.service.DossierDesVideos;
import com.kronos.chiron.video.service.LienVideo;
import com.kronos.chiron.video.service.PreparationVideo;
import com.kronos.chiron.video.service.VideoSerieService;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.forbidden;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;
import static com.kronos.chiron.core.exceptions.ErrorFactory.unprocessableEntity;
import static java.util.function.Function.identity;
import static java.util.stream.Collectors.toMap;

@Service
@Slf4j
@RequiredArgsConstructor
public class VideoSerieServiceImpl implements VideoSerieService {

    static final long TAILLE_MAX = 100L * 1024 * 1024;

    private final VideoSerieRepository videos;
    private final ExerciceDefinitionRepository definitions;
    private final DossierDesVideos dossier;
    private final DecoupeVideo decoupe;
    private final PreparationVideo preparation;
    private final LienVideo liens;
    private final Clock clock;

    @Override
    public VideoDto ouvrir(Long utilisateurId, OuvertureVideoDto ouverture) {
        return videos.findByUtilisateurIdAndCle(utilisateurId, ouverture.cle()).map(this::avancement)
                .orElseGet(() -> avancement(accueillir(utilisateurId, ouverture)));
    }

    private VideoSerie accueillir(Long utilisateurId, OuvertureVideoDto ouverture) {
        if (ouverture.taille() > TAILLE_MAX) throw badRequest("La vidéo dépasse 100 Mo.");
        if (!decoupe.disponible()) throw serviceUnavailable("Ce serveur ne sait pas lire les vidéos.");
        dossier.exigerDeLaPlace(ouverture.taille());
        Long definitionId = ouverture.definitionId();
        boolean connue = definitionId != null && definitions.existsById(definitionId);
        return videos.save(VideoSerie.builder().utilisateurId(utilisateurId).cle(ouverture.cle())
                .etat(EtatVideo.RECEPTION).taille(ouverture.taille()).exercice(ouverture.exercice())
                .definitionId(connue ? definitionId : null).poids(ouverture.poids()).reps(ouverture.reps())
                .creeLe(LocalDateTime.now(clock)).build());
    }

    // WHY: un morceau qui n'est pas celui attendu n'est pas une erreur. Le téléphone a perdu la réponse
    // précédente ; il lui suffit de lire ici où reprendre.
    @Override
    public VideoDto recevoir(Long utilisateurId, UUID cle, long debut, InputStream morceau) {
        VideoSerie video = exiger(utilisateurId, cle);
        long recus = dossier.recus(video.getId());
        boolean attendu = debut >= 0 && debut <= recus && recus < video.getTaille();
        if (video.getEtat() == EtatVideo.RECEPTION && attendu) {
            dossier.ecrire(video.getId(), debut, video.getTaille() - debut, morceau);
            reconnaitre(video);
        }
        return avancement(video);
    }

    private void reconnaitre(VideoSerie video) {
        long recus = dossier.recus(video.getId());
        boolean tropTot = recus < Conteneur.OCTETS_UTILES && recus < video.getTaille();
        if (video.getConteneur() != null || tropTot) return;
        Conteneur conteneur = Conteneur.reconnaitre(dossier.entete(video.getId())).orElse(null);
        if (conteneur == null) {
            videos.deleteById(video.getId());
            dossier.effacer(video.getId());
            throw unprocessableEntity("Ce fichier n'est pas une vidéo MP4, MOV ou WebM.");
        }
        video.setConteneur(conteneur);
        videos.save(video);
    }

    @Override
    public void signaler(Long utilisateurId, UUID cle, EchecEnvoiVideoDto echec) {
        VideoSerie video = exiger(utilisateurId, cle);
        log.warn("VIDEO_ENVOI_ECHEC numero={} debut={} statut={} erreur={} lecture={} essai={}", video.getId(),
                echec.debut(), echec.statut(), echec.erreur(), echec.lecture(), echec.essai());
    }

    @Override
    public VideoDto lire(Long utilisateurId, UUID cle) {
        return avancement(exiger(utilisateurId, cle));
    }

    private VideoDto avancement(VideoSerie video) {
        boolean enReception = video.getEtat() == EtatVideo.RECEPTION;
        long recus = enReception ? dossier.recus(video.getId()) : video.getTaille();
        if (enReception && video.getConteneur() != null && recus >= video.getTaille()) {
            preparation.preparer(video.getId());
        }
        return new VideoDto(video.getId(), video.getCle(), video.getEtat(), video.getTaille(), recus,
                video.getDureeMs(), video.getCreeLe(),
                video.getEtat() == EtatVideo.PRETE ? liens.relatif(video.getId()) : null);
    }

    @Transactional
    @Override
    public void supprimer(Long utilisateurId, UUID cle) {
        videos.detacher(utilisateurId, cle);
        videos.findByUtilisateurIdAndCle(utilisateurId, cle).ifPresent(video -> {
            videos.delete(video);
            effacerApresCommit(List.of(video.getId()));
        });
    }

    @Override
    public FichierVideoDto fichier(Long numero, long expire, String signature) {
        if (!liens.ouvre(numero, expire, signature)) throw forbidden("Ce lien a expiré : rouvre la vidéo.");
        Path chemin = dossier.video(numero);
        VideoSerie video = videos.findById(numero).filter(v -> v.getEtat() == EtatVideo.PRETE)
                .filter(v -> Files.exists(chemin)).orElseThrow(() -> notFound("Cette vidéo n'existe plus."));
        return new FichierVideoDto(chemin, video.getConteneur().getTypeMime());
    }

    @Transactional(readOnly = true)
    @Override
    public List<VideoDecriteDto> decrire(Long utilisateurId) {
        List<VideoSerie> toutes = videos.findByUtilisateurIdOrderByIdDesc(utilisateurId);
        if (toutes.isEmpty()) return List.of();
        Map<UUID, Serie> series = videos
                .findSeriesFilmees(utilisateurId, toutes.stream().map(VideoSerie::getCle).toList()).stream()
                .collect(toMap(Serie::getVideoCle, identity(), (premiere, autre) -> premiere));
        return toutes.stream().map(video -> decrite(video, series.get(video.getCle()))).toList();
    }

    private VideoDecriteDto decrite(VideoSerie video, Serie serie) {
        int recuPct = video.getEtat() == EtatVideo.RECEPTION
                ? (int) (dossier.recus(video.getId()) * 100 / video.getTaille())
                : 100;
        if (serie == null) {
            return new VideoDecriteDto(video.getId(), video.getEtat(), recuPct, video.getExercice(),
                    video.getDefinitionId(), effortNote(video), video.getDureeMs(), video.getCreeLe());
        }
        Exercice exercice = serie.getExercice();
        return new VideoDecriteDto(video.getId(), video.getEtat(), recuPct, EcritureSeance.nom(exercice),
                exercice.getDefinition() == null ? null : exercice.getDefinition().getId(),
                EcritureSeance.serie(serie), video.getDureeMs(),
                exercice.faitLe() == null ? video.getCreeLe() : exercice.faitLe());
    }

    private static String effortNote(VideoSerie video) {
        if (video.getReps() == null) return null;
        return EcritureSeance.charge(video.getReps(), video.getPoids() == null ? 0 : video.getPoids());
    }

    @Override
    public List<PlancheDto> apercu(Long utilisateurId, Long numero) {
        exigerPreparee(utilisateurId, numero);
        return dossier.lireApercu(numero);
    }

    @Override
    public List<PlancheDto> passage(Long utilisateurId, Long numero, double depuis, double duree) {
        VideoSerie video = exigerFichier(utilisateurId, numero);
        return decoupe.planches(dossier.video(numero), video.getConteneur(), depuis, duree, Rythme.EN_DIRECT);
    }

    @Override
    public String lienTemporaire(Long utilisateurId, Long numero) {
        return liens.complet(exigerFichier(utilisateurId, numero).getId());
    }

    @Transactional
    @Override
    public void effacerCellesDe(Long utilisateurId) {
        List<VideoSerie> siennes = videos.findByUtilisateurIdOrderByIdDesc(utilisateurId);
        videos.deleteAll(siennes);
        effacerApresCommit(siennes.stream().map(VideoSerie::getId).toList());
    }

    private void effacerApresCommit(List<Long> numeros) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            numeros.forEach(dossier::effacer);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                numeros.forEach(dossier::effacer);
            }
        });
    }

    private VideoSerie exiger(Long utilisateurId, UUID cle) {
        return videos.findByUtilisateurIdAndCle(utilisateurId, cle)
                .orElseThrow(() -> notFound("Cette vidéo n'existe plus."));
    }

    private VideoSerie exigerPreparee(Long utilisateurId, Long numero) {
        VideoSerie video = videos.findByIdAndUtilisateurId(numero, utilisateurId)
                .orElseThrow(() -> notFound("Aucune vidéo #" + numero + "."));
        if (video.getEtat() == EtatVideo.ILLISIBLE) throw unprocessableEntity("Cette vidéo n'a pas pu être lue.");
        if (video.getEtat() == EtatVideo.RECEPTION) {
            throw conflict("Cette vidéo n'est pas encore prête : son envoi ou sa préparation se termine.");
        }
        return video;
    }

    private VideoSerie exigerFichier(Long utilisateurId, Long numero) {
        VideoSerie video = exigerPreparee(utilisateurId, numero);
        if (video.getEtat() == EtatVideo.EFFACEE) {
            throw conflict("Le fichier de cette vidéo a été effacé après 90 jours : il n'en reste que l'aperçu.");
        }
        return video;
    }
}
