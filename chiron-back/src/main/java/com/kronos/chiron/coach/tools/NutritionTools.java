package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.LigneRequest;
import com.kronos.chiron.nutrition.dto.LigneRetireeDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionDto;
import com.kronos.chiron.nutrition.dto.RecetteDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuDto;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.Cuisson;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import com.kronos.chiron.nutrition.service.RecetteService;
import com.kronos.chiron.nutrition.service.SemaineTypeService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalTime;
import java.time.format.TextStyle;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.TreeMap;
import java.util.UUID;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

import static com.kronos.chiron.coach.tools.Ecrits.enClair;
import static com.kronos.chiron.coach.tools.Ecrits.entier;
import static com.kronos.chiron.coach.tools.Ecrits.macros;
import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toList;

@Component
@RequiredArgsConstructor
class NutritionTools implements Outillage {

    private static final Pattern CUIT = Pattern.compile(
            "\\b(cuite?s?|grillée?s?|bouillie?s?|rôtie?s?|poêlée?s?|frite?s?|sautée?s?|vapeur|dure?s?)\\b",
            Pattern.CASE_INSENSITIVE | Pattern.UNICODE_CASE | Pattern.UNICODE_CHARACTER_CLASS);
    private static final String EN_CENT_GRAMMES = "%s kcal, P %s g, G %s g, L %s g";
    private static final double GRAMMES_MAX = 10_000;
    private static final double KCAL_MAX = 900;
    private static final double MACRO_MAX = 100;
    private static final int ALIMENTS_MAX = 40;
    private static final int RECHERCHES_MAX = 20;
    private static final int PROPOSITIONS = 5;
    private static final int PERIODE_MAX_JOURS = 365;

    private final AlimentService aliments;
    private final JournalAlimentaireService journal;
    private final ObjectifNutritionService objectifs;
    private final RecetteService recettes;
    private final SemaineTypeService semaineType;
    private final Athletes athletes;
    private final Clock clock;

    @Tool("Lit la nutrition. Sans nbJours : une journée complète, avec l'identifiant de chaque ligne, la cible et ce qu'il reste. Avec nbJours : un jour par ligne, la moyenne et l'écart à la cible.")
    @Acces(value = Nature.LECTURE, titre = "Lire la nutrition")
    public Resultat lireNutrition(@ToolMemoryId Tour tour,
            @P(value = "Le jour, ou le dernier jour de la période, AAAA-MM-JJ ; aujourd'hui par défaut", required = false) String date,
            @P(value = "Période en jours, 365 au plus", required = false) Integer nbJours) {
        String username = username(tour);
        LocalDate aujourdhui = LocalDate.now(clock);
        LocalDate jour = Ecrits.lireJour(date, aujourdhui);
        if (nbJours == null || nbJours <= 1) return Resultat.lu(journee(journal.journee(username, jour), aujourdhui));
        return Resultat.lu(periode(username, jour, Math.min(nbJours, PERIODE_MAX_JOURS)));
    }

    @Tool("Lit la semaine type (repas prévus jour par jour), les repas créés par l'athlète et ses objectifs nutritionnels.")
    @Acces(value = Nature.LECTURE, titre = "Lire le plan de repas")
    public Resultat lirePlanRepas(@ToolMemoryId Tour tour) {
        String username = username(tour);
        ObjectifNutritionDto objectif = objectifs.lire(username);
        StringBuilder texte = new StringBuilder(objectif.cible() == null
                ? "Aucune cible : il manque au profil " + String.join(", ", objectif.manquants()) + "."
                : "Objectif " + enClair(objectif.but()) + ", activité " + enClair(objectif.activite())
                        + ", cible par jour : " + macros(objectif.cible())
                        + (objectif.automatique() ? " (calculée depuis le profil)." : " (choisie par l'athlète)."));
        Map<DayOfWeek, List<RepasPrevuDto>> parJour = semaineType.lister(username).stream()
                .collect(groupingBy(RepasPrevuDto::jourSemaine, TreeMap::new, toList()));
        texte.append(parJour.isEmpty() ? "\nSemaine type vide." : "\nSemaine type :");
        parJour.forEach((jour, prevus) -> texte.append("\n- ")
                .append(jour.getDisplayName(TextStyle.FULL, Locale.FRANCE)).append(" : ").append(noms(prevus)));
        List<RecetteDto> siennes = recettes.lister(username);
        texte.append(siennes.isEmpty() ? "\nAucun repas créé." : "\nRepas créés, par portion :");
        siennes.forEach(r -> texte.append("\n- ").append(r.nom()).append(" : ").append(macros(r.parPortion())));
        return Resultat.lu(texte.toString());
    }

    @Tool("Cherche des aliments bruts dans la table Ciqual et dans les aliments de l'athlète, plusieurs noms en un appel. Valeurs pour 100 g, crus ou secs.")
    @Acces(value = Nature.LECTURE, titre = "Chercher des aliments")
    public Resultat chercherAliments(@ToolMemoryId Tour tour,
            @P("Noms simples en français : Riz blanc, Poulet filet") List<String> noms) {
        List<String> cherches = noms == null ? List.of() : noms.stream().filter(n -> !Ecrits.estVide(n)).toList();
        if (cherches.isEmpty()) throw badRequest("Donne au moins un nom d'aliment.");
        if (cherches.size() > RECHERCHES_MAX) throw badRequest(RECHERCHES_MAX + " aliments au plus par recherche.");
        String username = username(tour);
        return Resultat.lu(cherches.stream().map(nom -> chercher(username, nom.strip())).collect(joining("\n\n")));
    }

    @Tool("Enregistre un repas entier en un seul appel. Donne les masses telles que servies, avec cuit=true si l'aliment a été pesé cuit : la conversion en cru se fait ici. Pour un plat préparé ou transformé, ajoute kcal, protéines, glucides et lipides de la portion.")
    @Acces(value = Nature.ECRITURE, titre = "Enregistrer un repas")
    public Resultat enregistrerRepas(@ToolMemoryId Tour tour, @P("Tous les aliments mangés") List<AlimentMange> mange,
            @P(value = "Moment du repas ; déduit de l'heure par défaut", required = false) MomentRepas moment,
            @P(value = "AAAA-MM-JJ ; aujourd'hui par défaut", required = false) String date) {
        if (mange == null || mange.isEmpty()) throw badRequest("Aucun aliment donné.");
        if (mange.size() > ALIMENTS_MAX) throw badRequest(ALIMENTS_MAX + " aliments au plus par repas.");
        LocalDate jour = Ecrits.lireJourPasse(date, LocalDate.now(clock));
        MomentRepas quand = moment == null ? momentPresent(jour) : moment;
        List<String> refus = mange.stream().map(NutritionTools::defaut).filter(Objects::nonNull).toList();
        if (!refus.isEmpty()) throw badRequest("Rien n'a été enregistré. " + String.join(" ", refus));
        Utilisateur athlete = athletes.de(tour);
        List<Pesee> pesees = peser(athlete, mange);
        AjoutDto ajout = journal.ajouter(athlete.getUsername(), new AjoutRepasRequest("coach-" + UUID.randomUUID(),
                jour, quand, pesees.stream().map(Pesee::ligne).toList(), null, null, null));
        List<ConsommationDto> ajoutees = ajout.journee().consommations().stream()
                .filter(c -> ajout.ajoutees().contains(c.id())).toList();
        MacrosDto total = ajoutees.stream().map(ConsommationDto::macros).reduce(MacrosDto.AUCUN, MacrosDto::plus);
        List<String> detail = IntStream.range(0, ajoutees.size())
                .mapToObj(i -> enUneLigne(ajoutees.get(i), pesees.get(i).cuits())).toList();
        return Resultat.ecrit(
                "Repas enregistré : " + macros(total) + ".\n" + String.join("\n", detail) + "\n"
                        + bilan(ajout.journee()),
                new Carte(Ecrits.capitale(enClair(quand)) + ", " + Ecrits.jourCourt(jour) + " : "
                        + entier(total.kcal()) + " kcal", detail),
                new Retour.RepasEnregistre(jour, ajout.ajoutees()));
    }

    @Tool("Retire des lignes du journal alimentaire. Lis d'abord lireNutrition pour leurs identifiants, puis demande l'accord de l'athlète.")
    @Acces(value = Nature.DESTRUCTION, titre = "Retirer des aliments", rejouable = true)
    public Resultat supprimerConsommations(@ToolMemoryId Tour tour, @P("Jour du repas, AAAA-MM-JJ") String date,
            @P("Identifiants des lignes à retirer") List<Long> ids) {
        if (ids == null || ids.isEmpty()) throw badRequest("Donne les identifiants des lignes à retirer.");
        LocalDate jour = Ecrits.lireJour(date, LocalDate.now(clock));
        String username = username(tour);
        List<ConsommationDto> visees = journal.journee(username, jour).consommations().stream()
                .filter(c -> ids.contains(c.id())).toList();
        if (visees.isEmpty()) {
            throw notFound("Aucune de ces lignes le " + Ecrits.jour(jour) + ". Relis lireNutrition.");
        }
        JourneeDto apres = journal.supprimer(username, jour, visees.stream().map(ConsommationDto::id).toList());
        return Resultat.ecrit(visees.size() + " ligne(s) retirée(s).\n" + bilan(apres),
                new Carte("Retiré du " + Ecrits.jourCourt(jour),
                        visees.stream().map(NutritionTools::enUneLigne).toList()),
                new Retour.RepasRetire(jour, visees.stream().map(LigneRetireeDto::de).toList()));
    }

    private MomentRepas momentPresent(LocalDate jour) {
        if (!jour.equals(LocalDate.now(clock))) throw badRequest("Précise le moment du repas pour un jour passé.");
        return MomentRepas.a(LocalTime.now(clock));
    }

    private String chercher(String username, String nom) {
        List<AlimentDto> trouves = aliments.chercher(username, nom);
        if (trouves.isEmpty()) {
            return nom + " : introuvable. Donne toi-même kcal et macros de la portion à enregistrerRepas.";
        }
        String rappel = CUIT.matcher(nom).find()
                ? " (valeurs crues ou sèches : donne la masse cuite avec cuit=true)"
                : "";
        return nom + rappel + " :\n" + trouves.stream().limit(PROPOSITIONS)
                .map(a -> "#" + a.id() + " " + a.nom() + " : " + EN_CENT_GRAMMES.formatted(entier(a.kcal()),
                        Ecrits.dixieme(a.proteines()), Ecrits.dixieme(a.glucides()), Ecrits.dixieme(a.lipides())))
                .collect(joining("\n"));
    }

    private List<Pesee> peser(Utilisateur athlete, List<AlimentMange> mange) {
        List<Long> cites = mange.stream().map(AlimentMange::alimentId).filter(Objects::nonNull).distinct().toList();
        Map<Long, Aliment> connus = aliments.charger(athlete.getId(), cites);
        List<AlimentDto> reconnus = new ArrayList<>();
        List<String> aCompleter = new ArrayList<>();
        for (AlimentMange aliment : mange) {
            AlimentDto trouve = aliment.alimentId() != null
                    ? AlimentDto.de(connus.get(aliment.alimentId()))
                    : aliment.porteSesValeurs() ? null : premier(athlete, aliment.nom());
            if (trouve == null && !aliment.porteSesValeurs()) aCompleter.add(aliment.nom());
            reconnus.add(trouve);
        }
        if (!aCompleter.isEmpty()) {
            throw badRequest("Rien n'a été enregistré. Absent de la table : " + String.join(", ", aCompleter)
                    + ". Renvoie tout le repas, avec kcal, protéines, glucides et lipides de la portion pour eux.");
        }
        return IntStream.range(0, mange.size()).mapToObj(i -> peser(athlete, mange.get(i), reconnus.get(i))).toList();
    }

    private AlimentDto premier(Utilisateur athlete, String nom) {
        return aliments.chercher(athlete.getUsername(), nom).stream().findFirst().orElse(null);
    }

    private Pesee peser(Utilisateur athlete, AlimentMange aliment, AlimentDto reconnu) {
        if (reconnu == null) {
            Long cree = aliments.creer(athlete.getUsername(), pourCentGrammes(aliment)).id();
            return new Pesee(new LigneRequest(cree, aliment.grammes(), null, null), null);
        }
        boolean cuit = aliment.cuit() == null ? CUIT.matcher(aliment.nom()).find() : aliment.cuit();
        if (!cuit || !Cuisson.change(reconnu)) {
            return new Pesee(new LigneRequest(reconnu.id(), aliment.grammes(), null, null), null);
        }
        return new Pesee(new LigneRequest(reconnu.id(), Cuisson.masseCrue(reconnu, aliment.grammes()), null, null),
                aliment.grammes());
    }

    private static String defaut(AlimentMange aliment) {
        if (aliment == null || Ecrits.estVide(aliment.nom())) return "Un aliment n'a pas de nom.";
        Double grammes = aliment.grammes();
        if (grammes == null || grammes <= 0 || grammes > GRAMMES_MAX)
            return "Masse invalide pour " + aliment.nom()
                    + ".";
        if (aliment.alimentId() != null || !aliment.porteSesValeurs()) return null;
        NouvelAlimentRequest pour100 = pourCentGrammes(aliment);
        boolean plausible = entre(pour100.kcal(), KCAL_MAX) && entre(pour100.proteines(), MACRO_MAX)
                && entre(pour100.glucides(), MACRO_MAX) && entre(pour100.lipides(), MACRO_MAX)
                && (pour100.fibres() == null || entre(pour100.fibres(), MACRO_MAX));
        return plausible
                ? null
                : "Valeurs impossibles pour " + aliment.nom() + " : donne celles de la portion entière.";
    }

    private static NouvelAlimentRequest pourCentGrammes(AlimentMange aliment) {
        double facteur = 100 / aliment.grammes();
        return new NouvelAlimentRequest(aliment.nom().strip(), aliment.kcal() * facteur, aliment.proteines() * facteur,
                aliment.glucides() * facteur, aliment.lipides() * facteur,
                aliment.fibres() == null ? null : aliment.fibres() * facteur, aliment.grammes(), true);
    }

    private static boolean entre(double valeur, double max) {
        return valeur >= 0 && valeur <= max;
    }

    private static String journee(JourneeDto journee, LocalDate aujourdhui) {
        StringBuilder texte = new StringBuilder(bilan(journee));
        if (journee.consommations().isEmpty()) texte.append("\nRien n'est enregistré ce jour-là.");
        if (journee.consommations().stream().anyMatch(ConsommationDto::duPlanning)) {
            texte.append(
                    "\nL'athlète n'avait rien noté : son planning a été compté comme mangé, sans qu'il le confirme.");
        }
        for (MomentRepas moment : MomentRepas.values()) {
            List<ConsommationDto> lignes = journee.consommations().stream().filter(c -> c.moment() == moment).toList();
            if (lignes.isEmpty()) continue;
            texte.append("\n").append(enClair(moment)).append(" :");
            lignes.forEach(c -> texte.append("\n  #").append(c.id()).append(" ").append(enUneLigne(c)));
        }
        if (!journee.prevus().isEmpty()) {
            texte.append(
                    journee.jour().isBefore(aujourdhui) ? "\nPrévus, jamais notés : " : "\nPrévus, pas encore pris : ")
                    .append(noms(journee.prevus()));
        }
        return texte.toString();
    }

    private static String bilan(JourneeDto journee) {
        String total = "Total du " + Ecrits.jour(journee.jour()) + " : " + macros(journee.total()) + ".";
        if (journee.objectif() == null) return total + " Aucune cible : le profil est incomplet.";
        MacrosDto cible = journee.objectif();
        MacrosDto pris = journee.total();
        return total + " Cible : " + macros(cible) + ". Reste : " + entier(cible.kcal() - pris.kcal()) + " kcal, P "
                + entier(cible.proteines() - pris.proteines()) + " g, G "
                + entier(cible.glucides() - pris.glucides()) + " g, L " + entier(cible.lipides() - pris.lipides())
                + " g.";
    }

    private String periode(String username, LocalDate fin, int nbJours) {
        List<BilanDuJourDto> renseignes = journal.bilans(username, fin.minusDays(nbJours - 1L), fin).stream()
                .filter(b -> b.total() != null).toList();
        if (renseignes.isEmpty()) return "Aucun repas enregistré sur " + nbJours + " jours.";
        MacrosDto moyenne = renseignes.stream().map(BilanDuJourDto::total).reduce(MacrosDto.AUCUN, MacrosDto::plus)
                .fois(1.0 / renseignes.size());
        double energie = Math.max(1, moyenne.proteines() * 4 + moyenne.glucides() * 4 + moyenne.lipides() * 9);
        StringBuilder texte = new StringBuilder(nbJours + " jours, dont " + renseignes.size()
                + " renseigné(s), seuls comptés.\nMoyenne : " + macros(moyenne) + " ; répartition "
                + entier(moyenne.proteines() * 400 / energie) + " % protéines, "
                + entier(moyenne.glucides() * 400 / energie) + " % glucides, "
                + entier(moyenne.lipides() * 900 / energie) + " % lipides.");
        renseignes.stream().map(BilanDuJourDto::objectif).filter(Objects::nonNull).mapToDouble(MacrosDto::kcal)
                .average().ifPresent(cible -> texte.append("\nCible moyenne : ").append(entier(cible))
                        .append(" kcal, écart ").append(Ecrits.signe((moyenne.kcal() - cible) / cible * 100))
                        .append(" %."));
        renseignes.reversed().forEach(b -> texte.append("\n- ").append(Ecrits.jour(b.jour())).append(" : ")
                .append(macros(b.total())));
        return texte.toString();
    }

    private static String enUneLigne(ConsommationDto c) {
        return enUneLigne(c, null);
    }

    private static String enUneLigne(ConsommationDto c, Double cuits) {
        return c.aliment().nom() + ", " + entier(c.quantiteG()) + " g"
                + (cuits == null ? "" : " (" + entier(cuits) + " g cuits)") + ", " + entier(c.macros().kcal())
                + " kcal, P " + entier(c.macros().proteines()) + " g";
    }

    private static String noms(List<RepasPrevuDto> prevus) {
        return prevus.stream()
                .map(p -> p.nom() + (p.quantiteG() == null ? "" : " " + entier(p.quantiteG()) + " g"))
                .collect(joining(", "));
    }

    private String username(Tour tour) {
        return athletes.de(tour).getUsername();
    }

    private record Pesee(LigneRequest ligne, Double cuits) {
    }
}
