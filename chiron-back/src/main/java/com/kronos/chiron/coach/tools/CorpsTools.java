package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.performance.dto.ExercisePerformanceDto;
import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.performance.service.PerformanceService;
import com.kronos.chiron.stats.dto.StatsOverviewDto;
import com.kronos.chiron.stats.service.StatsService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.visbody.model.BodyCompositionRecord;
import com.kronos.chiron.visbody.persistence.BodyCompositionRecordRepository;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.DoubleSummaryStatistics;
import java.util.List;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class CorpsTools implements Outillage {

    private static final double POIDS_MIN = 30;
    private static final double POIDS_MAX = 300;
    private static final double POIDS_STABLE_KG = 0.3;
    private static final int PESEES_DETAILLEES = 40;
    private static final int SCANS_DETAILLES = 6;

    private final PeseeService pesees;
    private final BodyCompositionRecordRepository scans;
    private final PerformanceService performances;
    private final StatsService statistiques;
    private final Athletes athletes;
    private final Clock clock;

    @Tool("Lit le profil complet : âge, taille, niveau, objectif, matériel, blessures, préférences, paliers de force et volume d'entraînement récent.")
    @Acces(value = Nature.LECTURE, titre = "Lire le profil")
    public Resultat lireProfil(@ToolMemoryId Tour tour) {
        Utilisateur athlete = athletes.de(tour);
        StatsOverviewDto volume = statistiques.getOverview(athlete.getUsername());
        PerformanceSummaryDto paliers = performances.getSummary(athlete.getUsername());
        String force = paliers.getExercises() == null || paliers.getExercises().isEmpty()
                ? "aucun exercice de référence noté"
                : paliers.getExercises().stream().map(CorpsTools::palier).collect(joining(" ; "));
        return Resultat.lu(PortraitAthlete.complet(athlete, LocalDate.now(clock))
                + "\nPalier global : " + paliers.getOverallTier() + " (niveau " + paliers.getOverallTierLevel() + "). "
                + force + "."
                + "\nEntraînement : " + volume.seances30() + " séances sur 30 jours, "
                + Ecrits.entier(volume.tonnageSemaine()) + " kg cette semaine, " + volume.streakSemaines()
                + " semaine(s) d'affilée"
                + (volume.dureeMoyenneMin() == null
                        ? ""
                        : ", " + Ecrits.entier(volume.dureeMoyenneMin()) + " min par séance")
                + ".");
    }

    @Tool("Lit le poids et la composition corporelle (masse grasse, muscle, métabolisme de base) sur une période.")
    @Acces(value = Nature.LECTURE, titre = "Lire le poids et la composition")
    public Resultat lireCorps(@ToolMemoryId Tour tour,
            @P(value = "Période en jours, 30 par défaut, 1095 au plus", required = false) Integer nbJours) {
        Utilisateur athlete = athletes.de(tour);
        LocalDate fin = LocalDate.now(clock);
        LocalDate debut = fin.minusDays(Ecrits.fenetre(nbJours, 30, 1095) - 1L);
        return Resultat.lu(poids(pesees.entre(athlete.getUsername(), debut, fin)) + "\n"
                + composition(scans.findByUtilisateurOrderByMesureLeAsc(athlete)));
    }

    @Tool("Enregistre une pesée, en kilogrammes.")
    @Acces(value = Nature.ECRITURE, titre = "Enregistrer une pesée", rejouable = true)
    public Resultat enregistrerPesee(@ToolMemoryId Tour tour, @P("Poids en kg") Double poids,
            @P(value = "AAAA-MM-JJ ; aujourd'hui par défaut", required = false) String date) {
        if (poids == null || poids < POIDS_MIN || poids > POIDS_MAX) throw badRequest("Poids impossible.");
        LocalDate jour = Ecrits.lireJourPasse(date, LocalDate.now(clock));
        String username = athletes.de(tour).getUsername();
        Double avant = pesees.entre(username, jour, jour).stream().findFirst().map(PeseeDto::poidsKg).orElse(null);
        double note = pesees.peser(username, new PeseeDto(jour, poids)).poidsKg();
        String valeur = Ecrits.dixieme(note) + " kg";
        return Resultat.ecrit("Pesée enregistrée : " + valeur + " le " + Ecrits.jour(jour) + "."
                + (avant == null ? "" : " Elle remplace " + Ecrits.dixieme(avant) + " kg."),
                new Carte("Pesée du " + Ecrits.jourCourt(jour), List.of(valeur)),
                new Retour.PeseeNotee(jour, avant, note));
    }

    private static String poids(List<PeseeDto> mesures) {
        if (mesures.isEmpty()) return "Aucune pesée sur la période.";
        PeseeDto premiere = mesures.getFirst();
        PeseeDto derniere = mesures.getLast();
        double variation = derniere.poidsKg() - premiere.poidsKg();
        DoubleSummaryStatistics bornes = mesures.stream().mapToDouble(PeseeDto::poidsKg).summaryStatistics();
        String tendance = Math.abs(variation) < POIDS_STABLE_KG ? "stable" : variation < 0 ? "perte" : "prise";
        return mesures.size() + " pesée(s), de " + Ecrits.dixieme(premiere.poidsKg()) + " à "
                + Ecrits.dixieme(derniere.poidsKg()) + " kg (" + Ecrits.signe(variation) + " kg, " + tendance
                + "), entre " + Ecrits.dixieme(bornes.getMin()) + " et " + Ecrits.dixieme(bornes.getMax()) + " kg.\n"
                + "Relevés : " + espacees(mesures).stream()
                        .map(p -> p.jour() + " " + Ecrits.dixieme(p.poidsKg())).collect(joining(", "));
    }

    // WHY: sur trois ans, une pesée par jour noierait la tendance. On en garde une quarantaine, espacées
    // régulièrement, la dernière comprise.
    private static List<PeseeDto> espacees(List<PeseeDto> mesures) {
        if (mesures.size() <= PESEES_DETAILLEES) return mesures;
        List<PeseeDto> gardees = new ArrayList<>();
        double pas = (mesures.size() - 1.0) / (PESEES_DETAILLEES - 1);
        for (int i = 0; i < PESEES_DETAILLEES; i++)
            gardees.add(mesures.get((int) Math.round(i * pas)));
        return gardees;
    }

    private static String composition(List<BodyCompositionRecord> scans) {
        if (scans.isEmpty()) return "Aucun scan de composition corporelle.";
        return "Composition corporelle, du plus récent au plus ancien :\n"
                + scans.reversed().stream().limit(SCANS_DETAILLES).map(CorpsTools::scan).collect(joining("\n"));
    }

    private static String scan(BodyCompositionRecord s) {
        List<String> mesures = new ArrayList<>();
        ajouter(mesures, "poids", s.getPoids(), " kg");
        ajouter(mesures, "masse grasse", s.getTgcPct(), " %");
        ajouter(mesures, "muscle", s.getMasseMusculaire(), " kg");
        ajouter(mesures, "masse maigre", s.getMmc(), " kg");
        ajouter(mesures, "métabolisme de base", s.getMbKcal(), " kcal par jour");
        ajouter(mesures, "graisse viscérale", s.getGraisseViscerale(), "");
        ajouter(mesures, "âge métabolique", s.getAgeMetabolique(), " ans");
        return "- " + Ecrits.jour(s.getMesureLe().toLocalDate()) + " : " + String.join(", ", mesures);
    }

    private static void ajouter(List<String> mesures, String nom, Double valeur, String unite) {
        if (valeur != null) mesures.add(nom + " " + Ecrits.dixieme(valeur) + unite);
    }

    private static String palier(ExercisePerformanceDto e) {
        return e.getNom() + " : " + e.getTier()
                + (e.getRm1Estime() == null ? "" : ", 1RM estimé " + Ecrits.dixieme(e.getRm1Estime()) + " kg");
    }
}
