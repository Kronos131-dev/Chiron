package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.course.model.CourseTrace;
import com.kronos.chiron.course.persistence.CourseTraceRepository;
import com.kronos.chiron.journalier.dto.EtatDuJourDto;
import com.kronos.chiron.journalier.service.ConseilDeForme;
import com.kronos.chiron.journalier.service.RecoveryService;
import com.kronos.chiron.sante.dto.SanteActiviteDto;
import com.kronos.chiron.sante.dto.SanteCardioHebdoDto;
import com.kronos.chiron.sante.dto.SanteResumeDto;
import com.kronos.chiron.sante.dto.SanteSyncEtatDto;
import com.kronos.chiron.sante.model.SanteJour;
import com.kronos.chiron.sante.model.SanteSommeil;
import com.kronos.chiron.sante.model.StatutSync;
import com.kronos.chiron.sante.persistence.SanteJourRepository;
import com.kronos.chiron.sante.persistence.SanteSommeilRepository;
import com.kronos.chiron.sante.service.SanteQueryService;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

@Component
@RequiredArgsConstructor
class RecuperationTools implements Outillage {

    private static final int JOURS_PAR_DEFAUT = 7;
    private static final int JOURS_MAX = 180;
    private static final int JOURS_DE_REFERENCE = 30;
    private static final int MESURES_MIN = 5;
    private static final int JOURS_DE_FORME = 3;
    private static final int ACTIVITES_COMPAREES_JOURS = 90;
    private static final int ACTIVITES_COMPARABLES_MIN = 3;
    private static final double SOMMEIL_MAX = 24;

    private final RecoveryService recuperation;
    private final SanteQueryService sante;
    private final SanteJourRepository jours;
    private final SanteSommeilRepository nuits;
    private final SeanceRepository seances;
    private final CourseTraceRepository courses;
    private final Athletes athletes;
    private final Clock clock;

    @Tool("Lit la forme jour par jour : ressenti, sommeil, fréquence cardiaque de repos, variabilité, pas, dépense. Donne les écarts à la normale et le type de séance conseillé aujourd'hui.")
    @Acces(value = Nature.LECTURE, titre = "Lire la récupération")
    public Resultat lireRecuperation(@ToolMemoryId Tour tour,
            @P(value = "Nombre de jours, 7 par défaut, 180 au plus", required = false) Integer nbJours,
            @P(value = "Dernier jour, AAAA-MM-JJ ; aujourd'hui par défaut", required = false) String jusquA) {
        Utilisateur athlete = athletes.de(tour);
        LocalDate aujourdhui = LocalDate.now(clock);
        LocalDate fin = Ecrits.lireJourPasse(jusquA, aujourdhui);
        LocalDate debut = fin.minusDays(Ecrits.fenetre(nbJours, JOURS_PAR_DEFAUT, JOURS_MAX) - 1L);
        Map<LocalDate, EtatDuJourDto> etats = parJour(recuperation.entre(athlete, debut, fin), EtatDuJourDto::date);
        Map<LocalDate, SanteJour> mesures = parJour(
                jours.findByUtilisateurAndDateBetweenOrderByDateAsc(athlete, debut, fin), SanteJour::getDate);
        Map<LocalDate, SanteSommeil> sommeils = nuits
                .findByUtilisateurAndDateBetweenOrderByDebutAsc(athlete, debut, fin).stream()
                .filter(n -> !n.isSieste())
                .collect(toMap(SanteSommeil::getDate, Function.identity(), RecuperationTools::laPlusLongue));
        StringBuilder texte = new StringBuilder();
        for (LocalDate jour = fin; !jour.isBefore(debut); jour = jour.minusDays(1)) {
            String ligne = decrire(etats.get(jour), sommeils.get(jour), mesures.get(jour));
            if (!ligne.isEmpty()) texte.append("- ").append(Ecrits.jour(jour)).append(" : ").append(ligne).append("\n");
        }
        if (texte.isEmpty()) texte.append("Rien d'enregistré sur la période.\n");
        if (fin.equals(aujourdhui)) ajouterLeJour(texte, athlete, aujourdhui);
        return Resultat.lu(texte.toString().strip());
    }

    @Tool("Lit les activités physiques, course et cardio compris : durée, fréquence cardiaque, zones, charge. Avec un identifiant : le détail d'une seule, avec ses temps au kilomètre.")
    @Acces(value = Nature.LECTURE, titre = "Lire les activités")
    public Resultat lireActivites(@ToolMemoryId Tour tour,
            @P(value = "Nombre de jours, 14 par défaut, 365 au plus", required = false) Integer nbJours,
            @P(value = "Identifiant d'une activité à détailler", required = false) Long id) {
        Utilisateur athlete = athletes.de(tour);
        if (id != null) return Resultat.lu(detail(athlete, id));
        int fenetre = Ecrits.fenetre(nbJours, 14, 365);
        List<SanteActiviteDto> activites = sante.getActivites(athlete, fenetre, null);
        String liste = activites.isEmpty()
                ? "Aucune activité sur " + fenetre + " jours."
                : activites.stream().map(a -> "- " + enUneLigne(a)).collect(joining("\n"));
        String semaines = sante.getCardioHebdo(athlete, Math.clamp(fenetre / 7, 1, 12)).stream()
                .filter(s -> s.chargeCardio() != null).map(RecuperationTools::semaine).collect(joining("\n"));
        return Resultat.lu(liste + (semaines.isEmpty() ? "" : "\nCharge cardio par semaine :\n" + semaines));
    }

    @Tool("Note le ressenti de l'athlète pour un jour. N'écris que ce qu'il a dit ; les champs vides restent inchangés.")
    @Acces(value = Nature.ECRITURE, titre = "Noter la forme", rejouable = true)
    public Resultat enregistrerEtat(@ToolMemoryId Tour tour,
            @P(value = "Heures de sommeil", required = false) Double sommeilHeures,
            @P(value = "Fatigue, de 1 (aucune) à 5 (épuisé)", required = false) Integer fatigue,
            @P(value = "Courbatures, de 1 (aucune) à 5 (très fortes)", required = false) Integer courbatures,
            @P(value = "Stress, de 1 (aucun) à 5 (très fort)", required = false) Integer stress,
            @P(value = "Énergie, de 1 (vidé) à 5 (à fond)", required = false) Integer energie,
            @P(value = "Remarque", required = false) String notes,
            @P(value = "AAAA-MM-JJ ; aujourd'hui par défaut", required = false) String date) {
        LocalDate jour = Ecrits.lireJourPasse(date, LocalDate.now(clock));
        if (sommeilHeures == null && fatigue == null && courbatures == null && stress == null && energie == null
                && Ecrits.estVide(notes)) {
            throw badRequest("Rien à noter : donne au moins un ressenti.");
        }
        if (sommeilHeures != null && (sommeilHeures < 0 || sommeilHeures > SOMMEIL_MAX)) {
            throw badRequest("Durée de sommeil impossible.");
        }
        for (Integer note : new Integer[]{fatigue, courbatures, stress, energie}) {
            if (note != null && (note < 1 || note > 5)) throw badRequest("Les notes vont de 1 à 5.");
        }
        Utilisateur athlete = athletes.de(tour);
        EtatDuJourDto avant = recuperation.lire(athlete, jour);
        recuperation.upsert(athlete, jour, sommeilHeures, fatigue, courbatures, stress, energie, notes);
        EtatDuJourDto apres = recuperation.lire(athlete, jour);
        String conseil = ConseilDeForme.pour(recuperation.entre(athlete, jour.minusDays(JOURS_DE_FORME - 1L), jour))
                .map(c -> " Séance conseillée : " + c + ".").orElse("");
        return Resultat.ecrit("Forme du " + Ecrits.jour(jour) + " notée : " + ressenti(apres) + "." + conseil,
                new Carte("Forme du " + Ecrits.jourCourt(jour), List.of(ressenti(apres))),
                new Retour.EtatNote(avant, apres));
    }

    private void ajouterLeJour(StringBuilder texte, Utilisateur athlete, LocalDate aujourdhui) {
        List<SanteJour> reference = jours.findByUtilisateurAndDateBetweenOrderByDateAsc(athlete,
                aujourdhui.minusDays(JOURS_DE_REFERENCE), aujourdhui);
        List<String> ecarts = new ArrayList<>();
        ecart("FC de repos", " bpm", reference, j -> enDecimal(j.getFcRepos()), ecarts);
        ecart("variabilité", " ms", reference, SanteJour::getVfcMs, ecarts);
        ecart("charge cardio", "", reference, SanteJour::getChargeCardio, ecarts);
        if (!ecarts.isEmpty()) {
            texte.append("Dernière mesure face à sa médiane sur ").append(JOURS_DE_REFERENCE).append(" jours : ")
                    .append(String.join(", ", ecarts)).append(".\n");
        }
        SanteResumeDto resume = sante.getResume(athlete);
        if (resume.scorePreparation() != null) {
            texte.append("Score de préparation du jour : ").append(resume.scorePreparation()).append("/100.\n");
        }
        ConseilDeForme.pour(recuperation.entre(athlete, aujourdhui.minusDays(JOURS_DE_FORME - 1L), aujourdhui))
                .ifPresent(c -> texte.append("Séance conseillée d'après son ressenti : ").append(c).append(".\n"));
        if (!resume.linked()) texte.append("Montre non reliée : aucune mesure automatique.\n");
        else if (resume.needsReconnect()) texte.append("La liaison avec la montre a expiré : il faut la refaire.\n");
        else
            ajouterLesPannes(texte, athlete);
    }

    // WHY: une mesure absente parce que la synchronisation a échoué ne dit rien de l'athlète. Le modèle
    // doit le savoir pour ne pas conclure à une journée sans pas ni sommeil.
    private void ajouterLesPannes(StringBuilder texte, Utilisateur athlete) {
        String pannes = sante.getSyncEtat(athlete).stream()
                .filter(e -> !StatutSync.OK.name().equals(e.statut()) && !StatutSync.VIDE.name().equals(e.statut()))
                .map(SanteSyncEtatDto::typeDonnee).collect(joining(", "));
        if (!pannes.isEmpty())
            texte.append("Synchronisation en échec, données à ignorer : ").append(pannes).append(".");
    }

    private static void ecart(String nom, String unite, List<SanteJour> reference,
            Function<SanteJour, Double> mesure, List<String> ecarts) {
        List<Double> valeurs = reference.stream().map(mesure).filter(Objects::nonNull).toList();
        if (valeurs.size() < MESURES_MIN) return;
        double mediane = mediane(valeurs);
        if (mediane <= 0) return;
        double derniere = valeurs.getLast();
        ecarts.add(nom + " " + Ecrits.entier(derniere) + unite + " (médiane " + Ecrits.entier(mediane) + ", "
                + Ecrits.signe((derniere - mediane) / mediane * 100) + " %)");
    }

    private String detail(Utilisateur athlete, Long id) {
        SanteActiviteDto activite = sante.getActiviteDetail(athlete, id)
                .orElseThrow(() -> notFound("Activité #" + id + " introuvable.")).activite();
        StringBuilder texte = new StringBuilder(enUneLigne(activite));
        List<Double> charges = sante.getActivites(athlete, ACTIVITES_COMPAREES_JOURS, null).stream()
                .filter(a -> a.typeActivite() == activite.typeActivite() && !a.id().equals(id))
                .map(SanteActiviteDto::chargeCardio).filter(Objects::nonNull).toList();
        if (activite.chargeCardio() != null && charges.size() >= ACTIVITES_COMPARABLES_MIN) {
            texte.append("\nCharge médiane de ses ").append(charges.size()).append(" activités du même type : ")
                    .append(Ecrits.entier(mediane(charges))).append(".");
        }
        if (activite.seanceId() != null) {
            seances.findById(activite.seanceId())
                    .filter(s -> s.getUtilisateur().getId().equals(athlete.getId()))
                    .ifPresent(s -> ajouterLaSeance(texte, athlete, s));
        }
        return texte.toString();
    }

    private void ajouterLaSeance(StringBuilder texte, Utilisateur athlete, Seance seance) {
        texte.append("\nSéance « ").append(seance.getTitre()).append(" » :");
        seance.getExercices().forEach(e -> texte.append("\n  · ").append(EcritureSeance.nom(e)).append(" : ")
                .append(EcritureSeance.series(e)));
        seance.getExercices().stream().flatMap(e -> e.getSeries().stream()).map(Serie::getCourseTraceId)
                .filter(Objects::nonNull)
                .flatMap(trace -> courses.findByIdAndUtilisateur(trace, athlete).stream())
                .forEach(trace -> texte.append("\n").append(course(trace)));
    }

    private static String course(CourseTrace trace) {
        return "Course : " + EcritureSeance.nombre(trace.getDistanceM() / 1000) + " km en "
                + trace.getDureeS() / 60 + " min " + trace.getDureeS() % 60 + " s, dénivelé "
                + Ecrits.entier(trace.getDenivelePositifM()) + " m"
                + (Ecrits.estVide(trace.getSplits()) ? "" : ". Temps au kilomètre : " + trace.getSplits());
    }

    private static String enUneLigne(SanteActiviteDto a) {
        List<String> mesures = new ArrayList<>();
        mesures.add(Duration.between(a.startTime(), a.endTime()).toMinutes() + " min");
        if (a.fcMoyenne() != null) mesures.add("FC moyenne " + Ecrits.entier(a.fcMoyenne()));
        if (a.fcMax() != null) mesures.add("FC max " + a.fcMax());
        if (a.calories() != null) mesures.add(a.calories() + " kcal" + (a.caloriesEstimees() ? " (estimées)" : ""));
        if (a.minutesZoneCardio() != null || a.minutesZonePic() != null) {
            mesures.add("zones modérée/cardio/pic " + minutes(a.minutesZoneBruleuse()) + "/"
                    + minutes(a.minutesZoneCardio()) + "/" + minutes(a.minutesZonePic()) + " min");
        }
        if (a.chargeCardio() != null) mesures.add("charge " + Ecrits.entier(a.chargeCardio()));
        return "#" + a.id() + " " + Ecrits.jour(a.startTime().toLocalDate()) + " " + Ecrits.enClair(a.typeActivite())
                + " : " + String.join(", ", mesures);
    }

    private static String semaine(SanteCardioHebdoDto s) {
        String cible = s.cibleBasse() == null || s.cibleHaute() == null
                ? ""
                : ", cible " + Ecrits.entier(s.cibleBasse()) + " à " + Ecrits.entier(s.cibleHaute());
        return "- semaine du " + s.semaineDebut() + " : " + Ecrits.entier(s.chargeCardio()) + cible;
    }

    private static String decrire(EtatDuJourDto etat, SanteSommeil nuit, SanteJour jour) {
        List<String> mesures = new ArrayList<>();
        if (nuit != null && nuit.getMinutesEndormi() != null) mesures.add(nuit(nuit));
        if (etat != null) {
            String ressenti = ressenti(nuit == null ? etat : sansSommeil(etat));
            if (!ressenti.isEmpty()) mesures.add(ressenti);
        }
        if (jour != null) {
            if (jour.getFcRepos() != null) mesures.add("FC repos " + jour.getFcRepos());
            if (jour.getVfcMs() != null) mesures.add("VFC " + Ecrits.entier(jour.getVfcMs()) + " ms");
            if (jour.getPas() != null) mesures.add(jour.getPas() + " pas");
            if (jour.getCaloriesTotales() != null) mesures.add(jour.getCaloriesTotales() + " kcal dépensées");
            if (jour.getMinutesZoneActive() != null) mesures.add(jour.getMinutesZoneActive() + " min actives");
            if (jour.getChargeCardio() != null) mesures.add("charge " + Ecrits.entier(jour.getChargeCardio()));
        }
        return String.join(", ", mesures);
    }

    private static String nuit(SanteSommeil n) {
        String stades = n.isStadesDisponibles()
                ? " (profond " + minutes(n.getMinutesProfond()) + ", paradoxal " + minutes(n.getMinutesParadoxal())
                        + " min)"
                : "";
        return "nuit " + n.getMinutesEndormi() / 60 + " h " + String.format("%02d", n.getMinutesEndormi() % 60)
                + stades + (n.getScore() == null ? "" : ", score " + n.getScore() + "/100");
    }

    private static String ressenti(EtatDuJourDto e) {
        List<String> notes = new ArrayList<>();
        if (e.sommeilHeures() != null) notes.add("sommeil " + EcritureSeance.nombre(e.sommeilHeures()) + " h");
        if (e.fatigue() != null) notes.add("fatigue " + e.fatigue() + "/5");
        if (e.courbatures() != null) notes.add("courbatures " + e.courbatures() + "/5");
        if (e.stress() != null) notes.add("stress " + e.stress() + "/5");
        if (e.energie() != null) notes.add("énergie " + e.energie() + "/5");
        if (!Ecrits.estVide(e.notes())) notes.add("« " + e.notes().strip() + " »");
        return String.join(", ", notes);
    }

    private static EtatDuJourDto sansSommeil(EtatDuJourDto e) {
        return new EtatDuJourDto(e.date(), null, e.fatigue(), e.courbatures(), e.stress(), e.energie(), e.notes());
    }

    private static SanteSommeil laPlusLongue(SanteSommeil a, SanteSommeil b) {
        return Objects.requireNonNullElse(a.getMinutesEndormi(), 0) >= Objects
                .requireNonNullElse(b.getMinutesEndormi(), 0) ? a : b;
    }

    private static double mediane(List<Double> valeurs) {
        List<Double> triees = valeurs.stream().sorted().toList();
        int milieu = triees.size() / 2;
        return triees.size() % 2 == 1 ? triees.get(milieu) : (triees.get(milieu - 1) + triees.get(milieu)) / 2;
    }

    private static String minutes(Integer minutes) {
        return minutes == null ? "?" : String.valueOf(minutes);
    }

    private static Double enDecimal(Integer valeur) {
        return valeur == null ? null : valeur.doubleValue();
    }

    private static <T> Map<LocalDate, T> parJour(List<T> lignes, Function<T, LocalDate> date) {
        return lignes.stream().collect(toMap(date, Function.identity(), (a, b) -> b));
    }
}
