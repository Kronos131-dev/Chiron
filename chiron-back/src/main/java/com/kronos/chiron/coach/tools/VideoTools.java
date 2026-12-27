package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Vue;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.dto.VideoDecriteDto;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.service.VideoSerieService;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.Stream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;
import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class VideoTools implements Outillage {

    private static final int AUTRES_CITEES = 10;
    private static final double PASSAGE_S = 4;
    private static final double PASSAGE_MIN_S = 0.4;
    private static final double MILLISECONDES = 1000.0;
    private static final String AUCUNE = "Aucune vidéo%s dans Chiron. L'athlète en ajoute une avec l'icône caméra d'une "
            + "série, pendant la séance ou depuis son journal.";
    private static final String LECTURE = "Lis chaque planche de gauche à droite, puis de haut en bas. L'instant est "
            + "écrit sur chaque image.";

    private final VideoSerieService videos;
    private final Bibliotheque bibliotheque;

    @Tool("Montre une série que l'athlète a filmée dans Chiron, en planches d'images datées. Sans numéro : sa dernière vidéo et la liste des autres. Regarde d'abord l'aperçu, puis redemande une ou deux répétitions de près avec depuis et jusquA.")
    @Acces(value = Nature.LECTURE, titre = "Regarder une vidéo", pour = Origine.ASSISTANT)
    public Resultat regarderVideo(@ToolMemoryId Tour tour,
            @P(value = "Numéro de la vidéo ; vide pour la dernière", required = false) Long video,
            @P(value = "Ne garder que les vidéos de cet exercice", required = false) String exercice,
            @P(value = "Début du passage à voir de près, en secondes", required = false) Double depuis,
            @P(value = "Fin du passage, en secondes : 2 à 6 après le début pour une répétition", required = false) Double jusquA,
            @P(value = "true pour recevoir l'adresse du fichier, si tu sais ouvrir une vidéo toi-même", required = false) Boolean lien) {
        Long athlete = tour.utilisateurId();
        List<VideoDecriteDto> connues = videos.decrire(athlete).stream().filter(duMouvement(exercice)).toList();
        Optional<VideoDecriteDto> choisie = connues.stream()
                .filter(v -> video == null ? montrable(v) : v.id().equals(video)).findFirst();
        if (video != null && choisie.isEmpty()) throw notFound("Aucune vidéo #" + video + ". " + autres(connues, null));
        if (choisie.isEmpty()) return Resultat.lu(connues.isEmpty() ? aucune(exercice) : autres(connues, null));
        VideoDecriteDto vue = choisie.get();
        if (!montrable(vue)) return Resultat.lu(titre(vue) + etat(vue) + ".");
        String texte = Stream.of(titre(vue), Boolean.TRUE.equals(lien) ? adresse(athlete, vue) : "",
                autres(connues, vue)).filter(ligne -> !ligne.isEmpty()).collect(joining("\n"));
        if (depuis == null && jusquA == null) {
            return Resultat.montre(texte,
                    () -> planches("Aperçu de toute la vidéo.", videos.apercu(athlete, vue.id())));
        }
        double duree = vue.dureeMs() == null ? 0 : vue.dureeMs() / MILLISECONDES;
        double debut = depuis == null ? 0 : Math.max(0, depuis);
        double fin = Math.min(duree, jusquA == null ? debut + PASSAGE_S : jusquA);
        if (fin - debut < PASSAGE_MIN_S) {
            throw badRequest(
                    "Passage introuvable : la vidéo dure " + Ecrits.dixieme(duree) + " s, et jusquA doit suivre "
                            + "depuis d'au moins une demi-seconde.");
        }
        return Resultat.montre(texte, () -> planches("Passage de " + Ecrits.dixieme(debut) + " à " + Ecrits.dixieme(fin)
                + " s.", videos.passage(athlete, vue.id(), debut, fin - debut)));
    }

    private Predicate<VideoDecriteDto> duMouvement(String exercice) {
        if (Ecrits.estVide(exercice)) return video -> true;
        String cherche = normaliser(exercice);
        Long fiche = bibliotheque.trouver(exercice).map(ExerciceDefinitionDto::id).orElse(null);
        return video -> fiche != null && Objects.equals(video.definitionId(), fiche)
                || video.exercice() != null && normaliser(video.exercice()).contains(cherche);
    }

    private static boolean montrable(VideoDecriteDto video) {
        return video.etat() == EtatVideo.PRETE || video.etat() == EtatVideo.EFFACEE;
    }

    private static String aucune(String exercice) {
        return AUCUNE.formatted(Ecrits.estVide(exercice) ? "" : " de « " + exercice.strip() + " »");
    }

    private String adresse(Long athlete, VideoDecriteDto video) {
        return "Adresse du fichier, valable une heure : " + videos.lienTemporaire(athlete, video.id());
    }

    private static Vue planches(String portee, List<PlancheDto> planches) {
        StringBuilder legende = new StringBuilder(portee).append(' ').append(LECTURE);
        for (int rang = 0; rang < planches.size(); rang++) {
            legende.append("\nPlanche ").append(rang + 1).append(", en secondes : ").append(planches.get(rang)
                    .instants().stream().map(Ecrits::centieme).collect(joining(" ; ")));
        }
        return new Vue(legende.toString(), planches.stream().map(PlancheDto::jpeg).toList());
    }

    private static String titre(VideoDecriteDto video) {
        return "Vidéo " + enUneLigne(video)
                + (video.dureeMs() == null ? "" : ", dure " + Ecrits.dixieme(video.dureeMs() / MILLISECONDES) + " s");
    }

    private static String autres(List<VideoDecriteDto> connues, VideoDecriteDto montree) {
        List<VideoDecriteDto> restantes = connues.stream().filter(v -> v != montree).toList();
        if (restantes.isEmpty()) return "";
        return "Autres vidéos : " + restantes.stream().limit(AUTRES_CITEES)
                .map(v -> enUneLigne(v) + etat(v)).collect(joining(" ; ")) + ".";
    }

    private static String enUneLigne(VideoDecriteDto video) {
        return Stream.of("#" + video.id() + " " + (video.exercice() == null ? "sans exercice" : video.exercice()),
                video.serie(), Ecrits.jour(video.faiteLe().toLocalDate())).filter(Objects::nonNull)
                .collect(joining(", "));
    }

    private static String etat(VideoDecriteDto video) {
        return switch (video.etat()) {
            case RECEPTION -> video.recuPct() < 100
                    ? " (envoi en cours, " + video.recuPct() + " %)"
                    : " (en préparation, prête dans une minute)";
            case ILLISIBLE -> " (illisible)";
            case EFFACEE -> " (aperçu seul)";
            case PRETE -> "";
        };
    }
}
