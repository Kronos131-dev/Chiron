package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.ChironMemoryNote;
import com.kronos.chiron.coach.model.MemoryNoteType;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.service.MemoryNoteService;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;
import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class MemoireTools implements Outillage {

    private static final int NOTES_LUES = 50;
    private static final int LONGUEUR_MAX = 2000;
    private static final String SEPARATEUR = " : ";

    private final MemoryNoteService notes;
    private final Bibliotheque bibliotheque;
    private final Athletes athletes;

    @Tool("Lit les notes durables sur l'athlète et les bilans techniques de ses mouvements, avec leur identifiant.")
    @Acces(value = Nature.LECTURE, titre = "Lire les notes")
    public Resultat lireNotes(@ToolMemoryId Tour tour,
            @P(value = "Type de note ; vide pour toutes", required = false) MemoryNoteType type,
            @P(value = "Ne garder que les bilans techniques de cet exercice", required = false) String exercice) {
        Utilisateur athlete = athletes.de(tour);
        boolean parExercice = !Ecrits.estVide(exercice);
        List<ChironMemoryNote> trouvees = parExercice || type != null
                ? notes.getByType(athlete, parExercice ? MemoryNoteType.TECHNIQUE : type)
                : notes.getRecent(athlete, NOTES_LUES);
        String debut = parExercice ? nomCanonique(exercice) + SEPARATEUR : "";
        String texte = trouvees.stream().filter(n -> n.getContent().startsWith(debut)).limit(NOTES_LUES)
                .map(n -> "#" + n.getId() + " " + Ecrits.enClair(n.getType()) + ", "
                        + Ecrits.jour(n.getCreatedAt().toLocalDate()) + " : " + n.getContent())
                .collect(joining("\n"));
        return Resultat.lu(texte.isEmpty() ? "Aucune note." : texte);
    }

    @Tool("Retient un fait durable sur l'athlète : blessure, préférence, objectif chiffré, engagement. Le fait seul, en une phrase, jamais tes conseils.")
    @Acces(value = Nature.ECRITURE, titre = "Retenir une note")
    public Resultat enregistrerNote(@ToolMemoryId Tour tour, @P("Type de note") MemoryNoteType type,
            @P("Le fait à retenir") String contenu) {
        if (Ecrits.estVide(contenu)) throw badRequest("La note est vide.");
        MemoryNoteType nature = type == null ? MemoryNoteType.NOTE_LIBRE : type;
        Utilisateur athlete = athletes.de(tour);
        Optional<ChironMemoryNote> connue = notes.getByType(athlete, nature).stream()
                .filter(n -> normaliser(n.getContent()).equals(normaliser(contenu))).findFirst();
        if (connue.isPresent()) return Resultat.lu("Déjà noté (#" + connue.get().getId() + ").");
        return ajouter(athlete, nature, abrege(contenu), "Retenu");
    }

    @Tool("Efface une note durable, à la demande de l'athlète. Son identifiant se lit dans le contexte ou avec lireNotes.")
    @Acces(value = Nature.DESTRUCTION, titre = "Oublier une note", rejouable = true)
    public Resultat oublierNote(@ToolMemoryId Tour tour, @P("Identifiant de la note") Long id) {
        Utilisateur athlete = athletes.de(tour);
        ChironMemoryNote note = notes.trouver(athlete, id)
                .orElseThrow(() -> notFound("Aucune note #" + id + "."));
        Retour retour = new Retour.NoteOubliee(note.getType(), note.getContent());
        String contenu = note.getContent();
        notes.delete(athlete, id);
        return Resultat.ecrit("Note #" + id + " effacée.", new Carte("Note effacée", List.of(contenu)), retour);
    }

    @Tool("Conserve le bilan technique d'un mouvement observé en vidéo, pour le comparer aux prochaines. N'écris que ce qui a été vu.")
    @Acces(value = Nature.ECRITURE, titre = "Conserver un bilan de mouvement", pour = Origine.ASSISTANT)
    public Resultat enregistrerBilanMouvement(@ToolMemoryId Tour tour, @P("Nom de l'exercice") String exercice,
            @P("Défauts et points forts observés") String constats,
            @P("Corrections à travailler, la plus importante d'abord") String corrections,
            @P(value = "Charge, répétitions et angle de prise de vue", required = false) String contexte) {
        if (Ecrits.estVide(exercice) || Ecrits.estVide(constats)) {
            throw badRequest("Le nom de l'exercice et les constats sont obligatoires.");
        }
        StringBuilder bilan = new StringBuilder(nomCanonique(exercice)).append(SEPARATEUR).append(constats.strip());
        if (!Ecrits.estVide(corrections)) bilan.append("\nÀ corriger : ").append(corrections.strip());
        if (!Ecrits.estVide(contexte)) bilan.append("\nContexte : ").append(contexte.strip());
        return ajouter(athletes.de(tour), MemoryNoteType.TECHNIQUE, bilan.toString(), "Bilan technique conservé");
    }

    private Resultat ajouter(Utilisateur athlete, MemoryNoteType type, String contenu, String titre) {
        ChironMemoryNote note = notes.save(athlete, type, contenu);
        return Resultat.ecrit(titre + " (#" + note.getId() + ").", new Carte(titre, contenu.lines().toList()),
                new Retour.NoteAjoutee(note.getId()));
    }

    private String nomCanonique(String nom) {
        return bibliotheque.trouver(nom.strip()).map(Bibliotheque::nom).orElse(nom.strip());
    }

    private static String abrege(String contenu) {
        String net = contenu.strip();
        return net.length() > LONGUEUR_MAX ? net.substring(0, LONGUEUR_MAX) : net;
    }
}
