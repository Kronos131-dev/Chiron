package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.salle.service.SalleService;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

@Component
@RequiredArgsConstructor
class SalleTools implements Outillage {

    private static final int EXERCICES_MAX = 150;
    private static final int LIGNES_MONTREES = 12;

    private final SalleService salles;
    private final ExerciceDefinitionService exercices;
    private final Bibliotheque bibliotheque;
    private final Athletes athletes;

    @Tool("Lit les salles de l'athlète : les exercices qu'il peut y faire, avec identifiant et repère, et sa dernière visite. À lire avant de construire une séance pour une salle.")
    @Acces(value = Nature.LECTURE, titre = "Lire les salles")
    public Resultat lireSalles(@ToolMemoryId Tour tour,
            @P(value = "Nom d'une salle ; vide pour toutes", required = false) String nom) {
        String username = athletes.de(tour).getUsername();
        List<SalleDto> toutes = salles.lire(username).salles();
        if (toutes.isEmpty()) return Resultat.lu("Aucune salle enregistrée. enregistrerSalle en crée une.");
        List<SalleDto> lues = Ecrits.estVide(nom)
                ? toutes
                : List.of(Salles.exiger(salles, username, nom));
        Map<Long, ExerciceCatalogueDto> fiches = fiches();
        return Resultat.lu(lues.stream().map(salle -> decrire(salle, fiches)).collect(joining("\n\n")));
    }

    @Tool("Note les exercices faisables dans une salle, par exemple d'après les machines photographiées. Crée la salle si ce nom est nouveau, complète sa liste sinon. Ne retire rien.")
    @Acces(value = Nature.ECRITURE, titre = "Enregistrer une salle")
    public Resultat enregistrerSalle(@ToolMemoryId Tour tour,
            @P("Nom de la salle, tel qu'il figure dans lireSalles si elle existe") String nom,
            @P("Exercices à ajouter à sa liste") List<MachineDeSalle> machines) {
        if (Ecrits.estVide(nom)) throw badRequest("Donne le nom de la salle.");
        List<MachineDeSalle> donnees = machines == null ? List.of() : machines;
        if (donnees.size() > EXERCICES_MAX) throw badRequest(EXERCICES_MAX + " exercices au plus par appel.");
        String username = athletes.de(tour).getUsername();
        Bibliotheque.Choix choix = bibliotheque.choix();
        Optional<SalleDto> connue = salles.nommee(username, nom);
        List<SalleExerciceDto> avant = connue.map(SalleDto::exercices).orElse(List.of());
        List<SalleExerciceDto> ajouts = donnees.stream().map(machine -> range(machine, choix, avant)).toList();
        List<SalleDto> autres = connue.isPresent() ? List.of() : salles.lire(username).salles();
        SalleDto ouverte = connue.orElseGet(() -> salles.creer(username, nom));
        SalleDto salle = ajouts.isEmpty() ? ouverte : salles.ranger(username, ouverte.id(), ajouts);
        String titre = "Salle « " + salle.nom() + " » " + (connue.isPresent() ? "complétée" : "créée");
        return Resultat.ecrit(titre + " : " + salle.exercices().size() + " exercice(s) dans sa liste."
                + (autres.isEmpty() ? "" : " Autres salles : " + noms(autres) + ".") + choix.rapprochements(),
                new Carte(titre, lignes(ajouts, choix)),
                new Retour.SalleEnregistree(salle.id(), connue.isEmpty(), avant, salle.exercices()));
    }

    private static SalleExerciceDto range(MachineDeSalle machine, Bibliotheque.Choix choix,
            List<SalleExerciceDto> avant) {
        if (machine == null || Ecrits.estVide(machine.exercice())) throw badRequest("Un exercice n'a pas de nom.");
        Long id = choix.exiger(machine.exercice()).id();
        String ancien = avant.stream().filter(e -> e.definitionId().equals(id) && e.repere() != null)
                .map(SalleExerciceDto::repere).findFirst().orElse(null);
        return new SalleExerciceDto(id, Ecrits.estVide(machine.repere()) ? ancien : machine.repere());
    }

    private static List<String> lignes(List<SalleExerciceDto> ajouts, Bibliotheque.Choix choix) {
        Map<Long, String> noms = choix.noms();
        List<String> lignes = new ArrayList<>(ajouts.stream().limit(LIGNES_MONTREES)
                .map(e -> noms.get(e.definitionId()) + (e.repere() == null ? "" : " (" + e.repere() + ")")).toList());
        if (ajouts.size() > LIGNES_MONTREES) lignes.add("et " + (ajouts.size() - LIGNES_MONTREES) + " autres");
        return lignes;
    }

    private static String decrire(SalleDto salle, Map<Long, ExerciceCatalogueDto> fiches) {
        String visite = salle.derniereFois() == null
                ? "aucune séance"
                : salle.seances() + " séance(s), la dernière le " + Ecrits.jour(salle.derniereFois().toLocalDate());
        String liste = salle.exercices().stream().filter(e -> fiches.containsKey(e.definitionId()))
                .map(e -> Bibliotheque.enUneLigne(fiches.get(e.definitionId()))
                        + (e.repere() == null ? "" : " — repère : " + e.repere()))
                .collect(joining("\n"));
        return "« " + salle.nom() + " », " + visite + ".\n"
                + (liste.isEmpty() ? "Aucun exercice dans sa liste." : liste);
    }

    private Map<Long, ExerciceCatalogueDto> fiches() {
        return exercices.catalogue().stream().collect(toMap(ExerciceCatalogueDto::id, fiche -> fiche));
    }

    private static String noms(List<SalleDto> salles) {
        return salles.stream().map(SalleDto::nom).collect(joining(", "));
    }
}
