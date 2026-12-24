package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.service.ContexteAthleteService;
import com.kronos.chiron.coach.tools.Acces.Nature;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;

@Component
@RequiredArgsConstructor
class ContexteTools implements Outillage {

    private final ContexteAthleteService contexte;
    private final ActionCoachService actions;

    @Tool("À appeler en premier : date et heure de l'athlète, profil, blessures, notes durables, séance en cours, forme du jour et nutrition restante.")
    @Acces(value = Nature.LECTURE, titre = "Lire le contexte", pour = Origine.ASSISTANT)
    public Resultat lireContexte(@ToolMemoryId Tour tour) {
        return Resultat.lu(contexte.decrire(tour.utilisateurId()));
    }

    @Tool("Annule une écriture faite par le coach ou un assistant et remet les données d'avant.")
    @Acces(value = Nature.ECRITURE, titre = "Annuler une action", rejouable = true)
    public Resultat annulerAction(@ToolMemoryId Tour tour,
            @P("Identifiant de l'action, donné quand elle a été faite") Long id) {
        if (id == null) throw badRequest("Donne l'identifiant de l'action.");
        ActionDto annulee = actions.annuler(tour.utilisateurId(), id);
        return Resultat.annule("« " + annulee.titre() + " » est annulé.", annulee);
    }
}
