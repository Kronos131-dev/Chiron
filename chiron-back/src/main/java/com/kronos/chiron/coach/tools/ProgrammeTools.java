package com.kronos.chiron.coach.tools;

import static java.util.stream.Collectors.joining;

import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.service.Soulevement;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class ProgrammeTools {

    private static final int REPOS_MIN = 15;
    private static final int REPOS_MAX = 900;
    private static final String INTROUVABLE = "Programme ou position introuvable. Relis getProgrammesModifiables.";
    private static final String EXERCICE_INCONNU = "Exercice inconnu de la bibliothèque. Utilise rechercherExercices.";
    private static final String REPOS_INVALIDE = "Le repos doit être compris entre 15 et 900 secondes.";

    private final ProgrammeService programmes;
    private final ExerciceDefinitionService exercices;
    private final SeanceMapper mapper;
    private final ToolUserResolver toolUserResolver;

    @Tool("Liste les programmes de l'utilisateur avec leur identifiant et, pour chaque exercice, sa position, ses séries, son repos et sa consigne. À lire juste avant toute modification.")
    public String getProgrammesModifiables(@ToolMemoryId String memoryId) {
        List<Seance> miens = programmes.getProgrammes(username(memoryId));
        if (miens.isEmpty()) return "Aucun programme.";
        return miens.stream().map(mapper::toDto).map(this::decrire).collect(joining("\n\n"));
    }

    @Tool("Modifie un exercice d'un programme : remplacement, séries cibles, repos ou consigne. Un paramètre absent reste inchangé.")
    public String modifierExerciceDuProgramme(@ToolMemoryId String memoryId, Long programmeId,
            @P("Position de l'exercice dans le programme, à partir de 1") Integer position,
            @P("Nom actuel de l'exercice à cette position, pour éviter toute erreur") String nomActuel,
            @P(value = "Nom exact du nouvel exercice, pour le remplacer", required = false) String nouvelExercice,
            @P(value = "Liste complète des séries cibles", required = false) List<SerieCible> series,
            @P(value = "Repos entre les séries, en secondes", required = false) Integer reposSecondes,
            @P(value = "Consigne technique affichée pendant la séance", required = false) String consigne,
            @P(value = "true si l'exercice se fait un côté à la fois ; les reps sont alors celles de chaque côté", required = false) Boolean unCoteALaFois) {
        if (reposInvalide(reposSecondes)) return REPOS_INVALIDE;
        SeanceDto programme = lire(memoryId, programmeId).orElse(null);
        if (programme == null || !designe(programme, position, nomActuel)) return INTROUVABLE;
        ExerciceDefinitionDto definition = null;
        if (estRempli(nouvelExercice)) {
            definition = trouver(nouvelExercice).orElse(null);
            if (definition == null) return EXERCICE_INCONNU;
        }
        List<ExerciceDto> liste = new ArrayList<>(programme.exercices());
        ExerciceDto avant = liste.get(position - 1);
        boolean parDefaut = definition == null ? avant.unilateral() : definition.unilateral();
        boolean unilateral = unCoteALaFois == null ? parDefaut : unCoteALaFois;
        boolean memeFaconDeNoter = definition == null && unilateral == avant.unilateral();
        liste.set(position - 1, new ExerciceDto(null,
                definition == null ? avant.nom() : definition.nomFr(),
                consigne == null ? avant.commentaire() : consigne.strip(),
                definition == null ? avant.exerciceDefinitionId() : definition.id(),
                series == null || series.isEmpty() ? avant.series() : enSeries(series),
                avant.blockId(), avant.blockType(), null, null, unilateral,
                reposSecondes == null ? avant.reposSecondes() : reposSecondes,
                memeFaconDeNoter ? avant.charges() : null));
        return enregistrer(memoryId, programme, liste);
    }

    @Tool("Ajoute un exercice à un programme existant, à la position voulue ou à la fin.")
    public String ajouterExerciceAuProgramme(@ToolMemoryId String memoryId, Long programmeId,
            @P("Nom exact de l'exercice dans la bibliothèque") String nomExercice,
            @P("Liste des séries cibles") List<SerieCible> series,
            @P(value = "Position voulue, à partir de 1", required = false) Integer position,
            @P(value = "Repos entre les séries, en secondes", required = false) Integer reposSecondes,
            @P(value = "Consigne technique", required = false) String consigne) {
        if (reposInvalide(reposSecondes)) return REPOS_INVALIDE;
        if (series == null || series.isEmpty()) return "Donne au moins une série.";
        SeanceDto programme = lire(memoryId, programmeId).orElse(null);
        if (programme == null) return INTROUVABLE;
        ExerciceDefinitionDto definition = estRempli(nomExercice) ? trouver(nomExercice).orElse(null) : null;
        if (definition == null) return EXERCICE_INCONNU;
        List<ExerciceDto> liste = new ArrayList<>(programme.exercices());
        int rang = position == null ? liste.size() : Math.clamp(position - 1L, 0, liste.size());
        liste.add(rang, new ExerciceDto(null, definition.nomFr(), consigne, definition.id(), enSeries(series), null,
                null, null, null, definition.unilateral(), reposSecondes));
        return enregistrer(memoryId, programme, liste);
    }

    @Tool("Retire un exercice d'un programme.")
    public String retirerExerciceDuProgramme(@ToolMemoryId String memoryId, Long programmeId,
            @P("Position de l'exercice, à partir de 1") Integer position,
            @P("Nom actuel de l'exercice à cette position") String nomActuel) {
        SeanceDto programme = lire(memoryId, programmeId).orElse(null);
        if (programme == null || !designe(programme, position, nomActuel)) return INTROUVABLE;
        if (programme.exercices().size() == 1) return "C'est le seul exercice du programme : rien n'a été retiré.";
        List<ExerciceDto> liste = new ArrayList<>(programme.exercices());
        liste.remove(position - 1);
        return enregistrer(memoryId, programme, liste);
    }

    private Optional<SeanceDto> lire(String memoryId, Long id) {
        return programmes.getProgrammes(username(memoryId)).stream()
                .filter(programme -> programme.getId().equals(id))
                .findFirst()
                .map(mapper::toDto);
    }

    private String enregistrer(String memoryId, SeanceDto avant, List<ExerciceDto> liste) {
        SeanceDto apres = new SeanceDto(avant.id(), avant.titre(), avant.note(), avant.startTime(), avant.endTime(),
                avant.weekNumber(), false, null, liste);
        programmes.sauvegarderProgramme(username(memoryId), apres);
        return "Programme modifié.\n" + decrire(apres);
    }

    private Optional<ExerciceDefinitionDto> trouver(String nom) {
        List<ExerciceDefinitionDto> trouves = exercices.search(nom, null, null, null);
        return trouves.stream().filter(e -> nom.strip().equalsIgnoreCase(e.nomFr())).findFirst()
                .or(() -> trouves.stream().findFirst());
    }

    private String username(String memoryId) {
        return toolUserResolver.load(memoryId).getUsername();
    }

    private String decrire(SeanceDto programme) {
        StringBuilder texte = new StringBuilder("Programme #" + programme.id() + " « " + programme.titre() + " »");
        int position = 1;
        for (ExerciceDto exercice : programme.exercices()) {
            texte.append("\n").append(position++).append(". ").append(exercice.nom()).append(" — ")
                    .append(exercice.series().stream().map(ProgrammeTools::decrire).collect(joining(", ")));
            String convention = Soulevement.convention(exercice.charges() == null ? 1 : exercice.charges(),
                    exercice.unilateral(), null);
            if (!convention.isEmpty()) texte.append(" (").append(convention).append(")");
            if (exercice.reposSecondes() != null)
                texte.append(" ; repos ").append(exercice.reposSecondes()).append(" s");
            if (exercice.blockType() != null) texte.append(" ; bloc ").append(exercice.blockType());
            if (estRempli(exercice.commentaire())) texte.append(" ; consigne : ").append(exercice.commentaire());
        }
        return texte.toString();
    }

    private static String decrire(SerieDto serie) {
        if (serie.dureeMin() != null) return serie.dureeMin() + " min";
        String reps = serie.reps() + " reps";
        return serie.poids() == null || serie.poids() == 0 ? reps : reps + " à " + serie.poids() + " kg";
    }

    private static List<SerieDto> enSeries(List<SerieCible> series) {
        return series.stream()
                .map(s -> new SerieDto(s.poids(), s.reps(), null, null, null, null, null, null, null, null))
                .toList();
    }

    private static boolean designe(SeanceDto programme, Integer position, String nom) {
        return position != null && position >= 1 && position <= programme.exercices().size() && nom != null
                && nom.strip().equalsIgnoreCase(programme.exercices().get(position - 1).nom().strip());
    }

    private static boolean reposInvalide(Integer secondes) {
        return secondes != null && (secondes < REPOS_MIN || secondes > REPOS_MAX);
    }

    private static boolean estRempli(String texte) {
        return texte != null && !texte.isBlank();
    }
}
