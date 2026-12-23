package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.ChironMemoryNote;
import com.kronos.chiron.coach.model.MemoryNoteType;
import com.kronos.chiron.coach.service.MemoryNoteService;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import java.util.List;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class MouvementTools {

    private static final String SEPARATEUR = " : ";

    private final MemoryNoteService notes;
    private final ExerciceDefinitionService exercices;
    private final ToolUserResolver toolUserResolver;

    @Tool("Conserve le bilan technique d'un mouvement observé en vidéo, pour le comparer aux prochaines. N'écris que ce qui a été vu.")
    public String enregistrerAnalyseMouvement(@ToolMemoryId String memoryId,
            @P("Nom de l'exercice, ex. Développé couché à la barre") String nomExercice,
            @P("Défauts et points forts observés") String constats,
            @P("Corrections à travailler, de la plus importante à la moins importante") String corrections,
            @P(value = "Charge, répétitions et angle de prise de vue", required = false) String contexte) {
        if (estVide(nomExercice) || estVide(constats)) return "Le nom de l'exercice et les constats sont obligatoires.";
        Utilisateur utilisateur = toolUserResolver.load(memoryId);
        StringBuilder bilan = new StringBuilder(nomCanonique(nomExercice)).append(SEPARATEUR).append(constats.strip());
        if (!estVide(corrections)) bilan.append("\nÀ corriger : ").append(corrections.strip());
        if (!estVide(contexte)) bilan.append("\nContexte : ").append(contexte.strip());
        ChironMemoryNote note = notes.save(utilisateur, MemoryNoteType.TECHNIQUE, bilan.toString());
        return "Bilan technique enregistré (id=" + note.getId() + ").";
    }

    @Tool("Récupère les bilans techniques déjà conservés, tous ou pour un exercice, du plus récent au plus ancien.")
    public String getAnalysesMouvement(@ToolMemoryId String memoryId,
            @P(value = "Nom de l'exercice, vide pour tous", required = false) String nomExercice) {
        List<ChironMemoryNote> bilans = notes.getByType(toolUserResolver.load(memoryId), MemoryNoteType.TECHNIQUE);
        String debut = estVide(nomExercice) ? "" : nomCanonique(nomExercice) + SEPARATEUR;
        String texte = bilans.stream()
                .filter(note -> note.getContent().startsWith(debut))
                .map(note -> "[#" + note.getId() + " | " + note.getCreatedAt().toLocalDate() + "] " + note.getContent())
                .collect(Collectors.joining("\n\n"));
        return texte.isEmpty() ? "Aucun bilan technique enregistré." : texte;
    }

    private String nomCanonique(String nom) {
        return exercices.search(nom, null, null, null).stream().findFirst()
                .map(ExerciceDefinitionDto::nomFr)
                .orElse(nom.strip());
    }

    private static boolean estVide(String texte) {
        return texte == null || texte.isBlank();
    }
}
