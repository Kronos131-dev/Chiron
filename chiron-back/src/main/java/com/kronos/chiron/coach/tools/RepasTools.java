package com.kronos.chiron.coach.tools;

import static java.util.stream.Collectors.joining;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.LigneRequest;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.PeseeService;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import java.time.Clock;
import java.time.DateTimeException;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.UUID;
import java.util.regex.Pattern;
import java.nio.charset.StandardCharsets;

@Component
@RequiredArgsConstructor
public class RepasTools {

    private static final Pattern CUIT = Pattern.compile(
            "\\b(cuite?s?|grillée?s?|bouillie?s?|rôtie?s?|poêlée?s?|frite?s?|sautée?s?|vapeur|dure?s?)\\b",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS);
    private static final Pattern CRU = Pattern.compile("\\b(crue?s?|sèches?|secs?)\\b",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS);
    private static final double GRAMMES_MAX = 10_000;
    private static final double KCAL_MAX = 900;
    private static final double MACRO_MAX = 100;
    private static final double POIDS_MIN = 30;
    private static final double POIDS_MAX = 300;
    private static final long FENETRE_DE_REPRISE_MS = 60_000;

    private final AlimentService aliments;
    private final JournalAlimentaireService journal;
    private final PeseeService pesees;
    private final ToolUserResolver toolUserResolver;
    private final Clock clock;

    @Tool("Cherche un aliment brut dans la base Ciqual et les aliments personnels de l'utilisateur. Valeurs pour 100 g.")
    public String chercherAliments(@ToolMemoryId String memoryId, String nom) {
        if (nom == null || nom.isBlank()) return "Nom d'aliment manquant.";
        List<AlimentDto> trouves = aliments.chercher(username(memoryId), nom);
        if (trouves.isEmpty()) return "Aucun aliment trouvé.";
        String rappel = CUIT.matcher(nom).find()
                ? "Valeurs du produit cru ou sec, pour 100 g : convertis la masse cuite avant d'enregistrer.\n"
                : "";
        return rappel + trouves.stream()
                .map(a -> "#" + a.id() + " " + a.nom() + " : " + a.kcal() + " kcal, P " + a.proteines() + " g, G "
                        + a.glucides() + " g, L " + a.lipides() + " g")
                .collect(joining("\n"));
    }

    @Tool("Enregistre un repas dans le journal alimentaire. La base ne contient que des aliments bruts, crus ou secs : donne la masse avant cuisson (200 g de riz cuit = environ 70 g cru). Pour un plat préparé ou transformé, ajoute kcal, protéines, glucides et lipides de la portion.")
    public String enregistrerRepas(@ToolMemoryId String memoryId,
            @P("PETIT_DEJEUNER, DEJEUNER, COLLATION ou DINER") String moment,
            @P("Les aliments mangés") List<AlimentMange> mange,
            @P(value = "AAAA-MM-JJ, aujourd'hui par défaut", required = false) String date) {
        if (mange == null || mange.isEmpty()) return "Aucun aliment fourni.";
        LocalDate jour = lireJour(date);
        MomentRepas quand = lireMoment(moment);
        if (jour == null) return "Date invalide : utilise AAAA-MM-JJ, sans date future.";
        if (quand == null) return "Moment invalide : PETIT_DEJEUNER, DEJEUNER, COLLATION ou DINER.";
        String username = username(memoryId);

        List<String> refus = mange.stream().map(this::defaut).filter(defaut -> defaut != null).toList();
        if (!refus.isEmpty()) return "Rien n'a été enregistré. " + String.join(" ", refus);
        List<Long> connus = new ArrayList<>();
        List<String> aCompleter = new ArrayList<>();
        for (AlimentMange aliment : mange) {
            Long id = aliment.alimentId();
            if (id == null && !aliment.porteSesValeurs()) {
                AlimentDto trouve = aliments.chercher(username, aliment.nom()).stream().findFirst().orElse(null);
                if (trouve == null) aCompleter.add(aliment.nom() + " (absent de la base)");
                else if (CUIT.matcher(aliment.nom()).find() && CRU.matcher(trouve.nom()).find()) {
                    aCompleter.add(aliment.nom() + " (la base n'a que « " + trouve.nom() + " », #" + trouve.id() + ")");
                } else
                    id = trouve.id();
            }
            connus.add(id);
        }
        if (!aCompleter.isEmpty()) {
            return "Rien n'a été enregistré. À préciser : " + String.join(", ", aCompleter)
                    + ". Renvoie tout le repas : soit avec alimentId et la masse crue équivalente, soit avec kcal, "
                    + "protéines, glucides et lipides de la portion.";
        }
        List<LigneRequest> lignes = new ArrayList<>();
        for (int i = 0; i < mange.size(); i++) {
            Long id = connus.get(i) == null ? creer(username, mange.get(i)) : connus.get(i);
            lignes.add(new LigneRequest(id, mange.get(i).grammes(), null, null));
        }
        AjoutDto ajout = journal.ajouter(username,
                new AjoutRepasRequest(cle(jour, quand, mange), jour, quand, lignes, null, null, null));
        return "Repas enregistré.\n" + decrire(ajout.journee());
    }

    @Tool("Récupère le journal alimentaire d'un jour avec l'identifiant de chaque ligne.")
    public String getJournalAlimentaire(@ToolMemoryId String memoryId,
            @P(value = "AAAA-MM-JJ, aujourd'hui par défaut", required = false) String date) {
        LocalDate jour = lireJour(date);
        if (jour == null) return "Date invalide : utilise AAAA-MM-JJ, sans date future.";
        return decrire(journal.journee(username(memoryId), jour));
    }

    @Tool("Supprime des lignes du journal alimentaire d'un jour, par leurs identifiants.")
    public String supprimerConsommations(@ToolMemoryId String memoryId, @P("AAAA-MM-JJ") String date, List<Long> ids) {
        LocalDate jour = lireJour(date);
        if (jour == null || ids == null || ids.isEmpty()) return "Date ou identifiants manquants.";
        return "Lignes supprimées.\n" + decrire(journal.supprimer(username(memoryId), jour, ids));
    }

    @Tool("Enregistre une pesée de l'utilisateur, en kilogrammes.")
    public String enregistrerPesee(@ToolMemoryId String memoryId, Double poids,
            @P(value = "AAAA-MM-JJ, aujourd'hui par défaut", required = false) String date) {
        LocalDate jour = lireJour(date);
        if (jour == null) return "Date invalide : utilise AAAA-MM-JJ, sans date future.";
        if (poids == null || poids < POIDS_MIN || poids > POIDS_MAX) return "Poids invalide.";
        pesees.peser(username(memoryId), new PeseeDto(jour, poids));
        return "Pesée enregistrée : " + poids + " kg le " + jour + ".";
    }

    private String defaut(AlimentMange aliment) {
        if (aliment.nom() == null || aliment.nom().isBlank()) return "Un aliment n'a pas de nom.";
        Double grammes = aliment.grammes();
        if (grammes == null || grammes <= 0 || grammes > GRAMMES_MAX)
            return "Masse invalide pour " + aliment.nom() + ".";
        if (aliment.alimentId() != null || !aliment.porteSesValeurs()) return null;
        NouvelAlimentRequest pour100 = pourCentGrammes(aliment);
        boolean plausible = entre(pour100.kcal(), KCAL_MAX) && entre(pour100.proteines(), MACRO_MAX)
                && entre(pour100.glucides(), MACRO_MAX) && entre(pour100.lipides(), MACRO_MAX)
                && (pour100.fibres() == null || entre(pour100.fibres(), MACRO_MAX));
        return plausible
                ? null
                : "Valeurs impossibles pour " + aliment.nom() + " : donne celles de la portion entière.";
    }

    private Long creer(String username, AlimentMange aliment) {
        return aliments.creer(username, pourCentGrammes(aliment)).id();
    }

    private static NouvelAlimentRequest pourCentGrammes(AlimentMange aliment) {
        double facteur = 100 / aliment.grammes();
        return new NouvelAlimentRequest(aliment.nom().strip(), aliment.kcal() * facteur, aliment.proteines() * facteur,
                aliment.glucides() * facteur, aliment.lipides() * facteur,
                aliment.fibres() == null ? null : aliment.fibres() * facteur, aliment.grammes(), true);
    }

    // WHY: un assistant rejoue parfois un appel dont la réponse s'est perdue. Dans la même minute, un
    // repas strictement identique est une reprise, pas une seconde assiette.
    private String cle(LocalDate jour, MomentRepas moment, List<AlimentMange> mange) {
        String contenu = clock.millis() / FENETRE_DE_REPRISE_MS + "|" + jour + "|" + moment + "|" + mange;
        return "mcp-" + UUID.nameUUIDFromBytes(contenu.getBytes(StandardCharsets.UTF_8));
    }

    private static String decrire(JourneeDto journee) {
        StringBuilder texte = new StringBuilder("Journée du ").append(journee.jour()).append(" : ")
                .append(decrire(journee.total().arrondis()));
        if (journee.objectif() != null) texte.append(" ; objectif ").append(decrire(journee.objectif().arrondis()));
        for (ConsommationDto c : journee.consommations()) {
            texte.append("\n#").append(c.id()).append(" ").append(c.moment()).append(" : ").append(c.aliment().nom())
                    .append(", ").append(c.quantiteG()).append(" g, ").append(decrire(c.macros()));
        }
        return texte.toString();
    }

    private static String decrire(MacrosDto macros) {
        return macros.kcal() + " kcal, P " + macros.proteines() + " g, G " + macros.glucides() + " g, L "
                + macros.lipides() + " g" + (macros.fibres() == null ? "" : ", fibres " + macros.fibres() + " g");
    }

    private LocalDate lireJour(String date) {
        LocalDate aujourdhui = LocalDate.now(clock);
        if (date == null || date.isBlank()) return aujourdhui;
        try {
            LocalDate jour = LocalDate.parse(date.strip());
            return jour.isAfter(aujourdhui) ? null : jour;
        } catch (DateTimeException e) {
            return null;
        }
    }

    private static MomentRepas lireMoment(String moment) {
        try {
            return moment == null ? null : MomentRepas.valueOf(moment.strip().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static boolean entre(double valeur, double max) {
        return valeur >= 0 && valeur <= max;
    }

    private String username(String memoryId) {
        return toolUserResolver.load(memoryId).getUsername();
    }
}
