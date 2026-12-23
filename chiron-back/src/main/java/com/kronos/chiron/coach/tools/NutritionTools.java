package com.kronos.chiron.coach.tools;

import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionDto;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.dto.RecetteDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuDto;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.nutrition.service.RecetteService;
import com.kronos.chiron.nutrition.service.SemaineTypeService;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.format.DateTimeParseException;
import java.time.format.TextStyle;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.TreeMap;
import java.util.stream.Collectors;

@Component
@RequiredArgsConstructor
public class NutritionTools {

    private static final int JOURS_PAR_DEFAUT = 7;
    private static final int JOURS_DE_POIDS_PAR_DEFAUT = 30;
    private static final int JOURS_MAX = 365;
    private static final double POIDS_STABLE_KG = 0.3;

    private final JournalAlimentaireService journal;
    private final ObjectifNutritionService objectifs;
    private final PeseeService pesees;
    private final RecetteService recettes;
    private final SemaineTypeService semaineType;
    private final ToolUserResolver toolUserResolver;
    private final Clock clock;

    @Tool("Récupère l'apport nutritionnel de l'utilisateur pour une date donnée (format YYYY-MM-DD ; null ou vide = aujourd'hui) : aliments consommés par repas, calories et macros, cibles, écart, et repas prévus pas encore pris.")
    public String getApportJournalier(@ToolMemoryId String memoryId,
            @P(value = "AAAA-MM-JJ, aujourd'hui par défaut", required = false) String date) {
        LocalDate jour;
        try {
            jour = date == null || date.isBlank() ? LocalDate.now(clock) : LocalDate.parse(date.trim());
        } catch (DateTimeParseException e) {
            return "Date invalide '" + date + "'. Utilise le format AAAA-MM-JJ ou laisse vide pour aujourd'hui.";
        }
        JourneeDto journee = journal.journee(username(memoryId), jour);
        StringBuilder res = new StringBuilder("Apport du " + jour + " :\n");
        if (journee.consommations().isEmpty()) res.append("Rien n'est enregistré ce jour-là.\n");
        for (MomentRepas moment : MomentRepas.values()) {
            String aliments = journee.consommations().stream().filter(c -> c.moment() == moment)
                    .map(this::prise).collect(Collectors.joining(", "));
            if (!aliments.isEmpty()) res.append("- ").append(moment).append(" : ").append(aliments).append("\n");
        }
        res.append("Total : ").append(macros(journee.total())).append("\n");
        if (journee.objectif() == null) {
            res.append("Aucune cible : le profil est incomplet.\n");
        } else {
            res.append("Cible : ").append(macros(journee.objectif())).append("\nÉcart : ")
                    .append(ecart(journee.total().kcal() - journee.objectif().kcal())).append("\n");
        }
        if (!journee.prevus().isEmpty()) {
            res.append("Prévus, pas encore pris : ").append(noms(journee.prevus())).append("\n");
        }
        return res.toString();
    }

    @Tool("Récupère les objectifs nutritionnels de l'utilisateur : type d'objectif (perte / maintien / prise), niveau d'activité, cibles calories et macros.")
    public String getObjectifsNutritionnels(@ToolMemoryId String memoryId) {
        ObjectifNutritionDto objectif = objectifs.lire(username(memoryId));
        if (objectif.cible() == null) {
            return "Aucune cible calculable. Il manque au profil : " + String.join(", ", objectif.manquants()) + ".";
        }
        return "Objectif : " + objectif.but() + ", activité : " + objectif.activite()
                + (objectif.automatique() ? " (calculé depuis le profil)" : " (saisi à la main)")
                + "\nCibles par jour : " + macros(objectif.cible());
    }

    @Tool("Analyse l'équilibre nutritionnel de l'utilisateur sur les N derniers jours (défaut 7) : moyenne calorique comparée à la cible, répartition moyenne en macros. Seuls les jours renseignés comptent.")
    public String analyserEquilibreMacros(@ToolMemoryId String memoryId,
            @P(value = "Nombre de jours", required = false) Integer nbJours) {
        int fenetre = fenetre(nbJours, JOURS_PAR_DEFAUT);
        LocalDate fin = LocalDate.now(clock);
        List<BilanDuJourDto> renseignes = journal.bilans(username(memoryId), fin.minusDays(fenetre - 1L), fin).stream()
                .filter(b -> b.total() != null).toList();
        if (renseignes.isEmpty()) return "Aucun apport enregistré sur les " + fenetre + " derniers jours.";
        MacrosDto moyenne = renseignes.stream().map(BilanDuJourDto::total).reduce(MacrosDto.AUCUN, MacrosDto::plus)
                .fois(1.0 / renseignes.size());
        double energie = Math.max(1, moyenne.proteines() * 4 + moyenne.glucides() * 4 + moyenne.lipides() * 9);
        StringBuilder res = new StringBuilder("Bilan sur " + fenetre + " jours, dont " + renseignes.size()
                + " renseigné(s) :\n- Moyenne par jour : " + macros(moyenne) + "\n");
        renseignes.stream().filter(b -> b.objectif() != null).mapToDouble(b -> b.objectif().kcal()).average()
                .ifPresent(cible -> res.append("- Cible moyenne : ").append(entier(cible)).append(" kcal, ")
                        .append(ecart(moyenne.kcal() - cible)).append(" (")
                        .append(entier(Math.abs(moyenne.kcal() - cible) / cible * 100)).append(" %)\n"));
        return res.append("- Répartition : ").append(entier(moyenne.proteines() * 400 / energie))
                .append(" % protéines, ")
                .append(entier(moyenne.glucides() * 400 / energie)).append(" % glucides, ")
                .append(entier(moyenne.lipides() * 900 / energie)).append(" % lipides").toString();
    }

    @Tool("Récupère l'évolution du poids de l'utilisateur sur les N derniers jours (défaut 30) : première et dernière pesée, tendance (perte / prise / stable), minimum et maximum.")
    public String getEvolutionPoids(@ToolMemoryId String memoryId,
            @P(value = "Nombre de jours", required = false) Integer nbJours) {
        int fenetre = fenetre(nbJours, JOURS_DE_POIDS_PAR_DEFAUT);
        LocalDate fin = LocalDate.now(clock);
        List<PeseeDto> mesures = pesees.entre(username(memoryId), fin.minusDays(fenetre - 1L), fin);
        if (mesures.isEmpty()) return "Aucune pesée enregistrée sur les " + fenetre + " derniers jours.";
        PeseeDto premiere = mesures.getFirst();
        PeseeDto derniere = mesures.getLast();
        double variation = derniere.poidsKg() - premiere.poidsKg();
        String tendance = Math.abs(variation) < POIDS_STABLE_KG ? "stable" : variation < 0 ? "perte" : "prise";
        var bornes = mesures.stream().mapToDouble(PeseeDto::poidsKg).summaryStatistics();
        return "Poids sur " + fenetre + " jours, " + mesures.size() + " pesée(s) :\n- Première : "
                + kilos(premiere.poidsKg()) + " (" + premiere.jour() + ")\n- Dernière : " + kilos(derniere.poidsKg())
                + " (" + derniere.jour() + ")\n- Variation : " + kilos(variation) + " (" + tendance + ")\n- Bornes : "
                + kilos(bornes.getMin()) + " à " + kilos(bornes.getMax());
    }

    @Tool("Récupère la semaine type de l'utilisateur (repas prévus jour par jour) et la liste de ses recettes avec leurs valeurs par portion.")
    public String getPlanningRepas(@ToolMemoryId String memoryId) {
        String username = username(memoryId);
        Map<DayOfWeek, List<RepasPrevuDto>> parJour = semaineType.lister(username).stream()
                .collect(Collectors.groupingBy(RepasPrevuDto::jourSemaine, TreeMap::new, Collectors.toList()));
        StringBuilder res = new StringBuilder("Semaine type :\n");
        if (parJour.isEmpty()) res.append("Aucun repas prévu.\n");
        parJour.forEach((jour, prevus) -> res.append("- ").append(jour.getDisplayName(TextStyle.FULL, Locale.FRANCE))
                .append(" : ").append(noms(prevus)).append("\n"));
        List<RecetteDto> siennes = recettes.lister(username);
        res.append("Recettes, par portion :\n");
        if (siennes.isEmpty()) res.append("Aucune recette.");
        siennes.forEach(
                r -> res.append("- ").append(r.nom()).append(" : ").append(macros(r.parPortion())).append("\n"));
        return res.toString();
    }

    private String username(String memoryId) {
        return toolUserResolver.load(memoryId).getUsername();
    }

    private int fenetre(Integer nbJours, int parDefaut) {
        return nbJours == null || nbJours <= 0 ? parDefaut : Math.min(nbJours, JOURS_MAX);
    }

    private String prise(ConsommationDto c) {
        return c.aliment().nom() + " " + entier(c.quantiteG()) + " g";
    }

    private String noms(List<RepasPrevuDto> prevus) {
        return prevus.stream()
                .map(p -> p.nom() + (p.quantiteG() == null ? "" : " " + entier(p.quantiteG()) + " g") + " ("
                        + p.moment() + ")")
                .collect(Collectors.joining(", "));
    }

    private String macros(MacrosDto m) {
        return entier(m.kcal()) + " kcal, " + entier(m.proteines()) + " g protéines, " + entier(m.glucides())
                + " g glucides, " + entier(m.lipides()) + " g lipides"
                + (m.fibres() == null ? "" : ", " + entier(m.fibres()) + " g fibres");
    }

    private String ecart(double kcal) {
        if (Math.abs(kcal) < 1) return "à la cible";
        return entier(Math.abs(kcal)) + (kcal > 0 ? " kcal au-dessus" : " kcal en dessous");
    }

    private String entier(double valeur) {
        return String.format(Locale.FRANCE, "%.0f", valeur);
    }

    private String kilos(double valeur) {
        return String.format(Locale.FRANCE, "%.1f kg", valeur);
    }
}
