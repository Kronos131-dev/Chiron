package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.dto.ExerciceTelephoneDto;
import com.kronos.chiron.seance.dto.OrdreSuiviDto;
import com.kronos.chiron.seance.dto.SeanceOuverteDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;
import com.kronos.chiron.seance.dto.SerieTelephoneDto;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import com.kronos.chiron.seance.service.Soulevement;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.IntStream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

@Component
@RequiredArgsConstructor
class SeanceEnCoursTools implements Outillage {

    private static final Duration A_L_ECRAN = Duration.ofSeconds(20);
    private static final int CHANGEMENTS_MAX = 20;
    private static final DateTimeFormatter HEURE = DateTimeFormatter.ofPattern("HH:mm");

    private final SeanceTelephoneService telephone;
    private final SeanceRepository seances;
    private final ExerciceDefinitionRepository definitions;
    private final SalleService salles;
    private final Bibliotheque bibliotheque;
    private final Clock clock;

    @Tool("Montre la séance que l'athlète est en train de faire : exercices numérotés, séries faites et à faire, charges, exercice affiché, salle.")
    @Acces(value = Nature.LECTURE, titre = "Lire la séance en cours")
    public Resultat lireSeanceEnCours(@ToolMemoryId Tour tour) {
        Optional<SeanceOuverteDto> ouverte = telephone.ouverte(tour.utilisateurId());
        if (ouverte.isPresent()) return Resultat.lu(decrire(tour.utilisateurId(), ouverte.get()));
        return Resultat.lu(seances.findEnCours(tour.utilisateurId()).map(SeanceEnCoursTools::parLeCoach)
                .orElse("Aucune séance en cours dans l'application."));
    }

    @Tool("Change la séance ouverte dans l'application : ajoute, remplace ou retire un exercice, ajoute ou corrige des séries, enchaîne en superset. Appelle lireSeanceEnCours juste avant, et regroupe les changements en un seul appel.")
    @Acces(value = Nature.ECRITURE, titre = "Modifier la séance en cours")
    public Resultat modifierSeanceEnCours(@ToolMemoryId Tour tour,
            @P("Changements, appliqués dans l'ordre") List<ChangementSeance> changements) {
        if (changements == null || changements.isEmpty()) throw badRequest("Donne au moins un changement.");
        if (changements.size() > CHANGEMENTS_MAX) throw badRequest("Vingt changements au plus par appel.");
        SeanceOuverteDto ouverte = telephone.ouverte(tour.utilisateurId())
                .orElseThrow(() -> conflict("Aucune séance ouverte dans l'application : rien n'a été changé. "
                        + "enregistrerSeries note des séries sans l'application, preparerSeance en prépare une."));
        Bibliotheque.Choix choix = bibliotheque.choix();
        TraductionSeance traduction = new TraductionSeance(ouverte.seance(), choix);
        changements.forEach(traduction::ajouter);
        String resume = String.join(" ; ", traduction.lignes());
        Long ordre = telephone.ordonner(tour.utilisateurId(), ouverte.seance(), traduction.actions(), resume);
        return Resultat.ecrit("Envoyé à la séance : " + resume + ". " + quand(ouverte) + choix.rapprochements(),
                new Carte("Séance « " + ouverte.seance().titre() + " »", traduction.lignes()),
                new Retour.OrdreEnvoye(ordre));
    }

    private String quand(SeanceOuverteDto ouverte) {
        return estAffichee(ouverte)
                ? "L'application l'applique dans les secondes qui viennent ; lireSeanceEnCours le confirme."
                : "La séance n'est pas à l'écran : le changement s'appliquera dès que l'athlète y reviendra. Dis-le.";
    }

    private boolean estAffichee(SeanceOuverteDto ouverte) {
        return ouverte.vueLe().isAfter(LocalDateTime.now(clock).minus(A_L_ECRAN));
    }

    private String decrire(Long utilisateurId, SeanceOuverteDto ouverte) {
        SeanceTelephoneDto seance = ouverte.seance();
        String salle = Optional.ofNullable(seance.salleId()).map(salles.noms(utilisateurId)::get)
                .map(nom -> ", à « " + nom + " »").orElse("");
        String debut = seance.commenceeLe() == null ? "" : ", commencée à " + seance.commenceeLe().format(HEURE);
        String entete = "« " + seance.titre() + " »" + debut + salle + ". "
                + (estAffichee(ouverte)
                        ? "À l'écran en ce moment."
                        : "Dernières nouvelles à " + ouverte.vueLe().format(HEURE) + ".");
        return entete + "\n" + exercices(seance) + ordres(telephone.derniersOrdres(utilisateurId, seance.cle()));
    }

    private String exercices(SeanceTelephoneDto seance) {
        List<ExerciceTelephoneDto> exercices = seance.exercices();
        if (exercices.isEmpty()) return "Aucun exercice pour l'instant.";
        Map<Long, TypeEquipement> materiel = definitions
                .findAllById(exercices.stream().map(ExerciceTelephoneDto::definitionId).filter(Objects::nonNull)
                        .distinct().toList())
                .stream().filter(definition -> definition.getTypeEquipement() != null)
                .collect(toMap(ExerciceDefinition::getId, ExerciceDefinition::getTypeEquipement));
        return IntStream.range(0, exercices.size())
                .mapToObj(rang -> (rang + 1) + ". " + decrire(exercices.get(rang), materiel)
                        + (Objects.equals(seance.courant(), rang + 1) ? " ← affiché" : ""))
                .collect(joining("\n"));
    }

    private static String decrire(ExerciceTelephoneDto exercice, Map<Long, TypeEquipement> materiel) {
        String convention = Soulevement.convention(Objects.requireNonNullElse(exercice.charges(), 1),
                exercice.unilateral(), materiel.get(exercice.definitionId()));
        String bloc = exercice.blockId() == null
                ? ""
                : " [" + Ecrits.enClair(Objects.requireNonNullElse(exercice.blockType(), "SUPERSET")) + " "
                        + exercice.blockId() + "]";
        String series = IntStream.range(0, exercice.series().size())
                .mapToObj(rang -> "série " + (rang + 1) + " " + decrire(exercice, exercice.series().get(rang)))
                .collect(joining(", "));
        return exercice.nom() + (exercice.definitionId() == null ? "" : " #" + exercice.definitionId())
                + (convention.isEmpty() ? "" : " (" + convention + ")") + bloc + " : "
                + (series.isEmpty() ? "aucune série" : series);
    }

    private static String decrire(ExerciceTelephoneDto exercice, SerieTelephoneDto serie) {
        String etat = serie.faite() ? "faite" : "à faire";
        if (exercice.sansCharge() || serie.reps() == null) return etat;
        return EcritureSeance.charge(serie.reps(), Objects.requireNonNullElse(serie.poids(), 0.0)) + " " + etat;
    }

    private static String ordres(List<OrdreSuiviDto> ordres) {
        if (ordres.isEmpty()) return "";
        return ordres.stream().map(ordre -> "- " + ordre.resume() + " : " + switch (ordre.etat()) {
            case EN_ATTENTE -> "pas encore appliqué, donc absent de la liste ci-dessus";
            case APPLIQUE -> "appliqué";
            case REFUSE -> "refusé, l'exercice ou la série visée n'y est plus";
            case ANNULE -> "annulé";
        }).collect(joining("\n", "\nDerniers changements demandés :\n", ""));
    }

    private static String parLeCoach(Seance seance) {
        return "« " + seance.getTitre() + " », ouverte par le coach ou un assistant, hors de l'application. "
                + "Elle se complète avec enregistrerSeries et corrigerSerie, pas avec modifierSeanceEnCours.\n"
                + seance.getExercices().stream()
                        .map(e -> "- " + EcritureSeance.nom(e) + " : " + EcritureSeance.series(e))
                        .collect(joining("\n"));
    }
}
