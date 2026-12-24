package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.stats.dto.BilanHebdoDto;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Record;
import com.kronos.chiron.stats.service.BilanHebdoService;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.List;
import java.util.function.Function;
import java.util.stream.Stream;

import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class BilanTools implements Outillage {

    private static final int SEMAINES_PAR_DEFAUT = 4;
    private static final int SEMAINES_MAX = 52;
    private static final String ABSENT = "-";
    private static final List<Colonne> COLONNES = List.of(
            new Colonne("séances", b -> positif(b.entrainement().seances())),
            new Colonne("séries", b -> positif(b.entrainement().series())),
            new Colonne("minutes", b -> positif(b.entrainement().minutes())),
            new Colonne("kg soulevés", b -> positif(b.entrainement().tonnage())),
            new Colonne("km", b -> b.entrainement().kilometres() == 0
                    ? null
                    : Ecrits.dixieme(b.entrainement().kilometres())),
            new Colonne("kcal/jour", b -> entier(b.nutrition().kcal())),
            new Colonne("cible kcal", b -> entier(b.nutrition().cibleKcal())),
            new Colonne("protéines g/jour", b -> entier(b.nutrition().proteines())),
            new Colonne("cible protéines", b -> entier(b.nutrition().cibleProteines())),
            new Colonne("jours de repas notés", b -> positif(b.nutrition().joursNotes())),
            new Colonne("poids kg", b -> dixieme(b.poidsKg())),
            new Colonne("sommeil h", b -> dixieme(b.forme().sommeilHeures())),
            new Colonne("FC repos", b -> entier(b.forme().fcRepos())),
            new Colonne("VFC ms", b -> entier(b.forme().vfcMs())),
            new Colonne("pas/jour", b -> entier(b.forme().pas())),
            new Colonne("charge cardio", b -> entier(b.forme().chargeCardio())),
            new Colonne("énergie /5", b -> dixieme(b.forme().energie())),
            new Colonne("fatigue /5", b -> dixieme(b.forme().fatigue())),
            new Colonne("courbatures /5", b -> dixieme(b.forme().courbatures())));

    private final BilanHebdoService bilans;
    private final Athletes athletes;
    private final Clock clock;

    @Tool("Compare les semaines entre elles, une ligne par semaine : séances, volume, séries par muscle, records, nutrition, poids, sommeil, cœur et ressenti. À préférer à plusieurs lectures pour un bilan, une tendance ou un lien entre deux données.")
    @Acces(value = Nature.LECTURE, titre = "Lire le bilan par semaine")
    public Resultat lireBilan(@ToolMemoryId Tour tour,
            @P(value = "Nombre de semaines, 4 par défaut, 52 au plus", required = false) Integer nbSemaines,
            @P(value = "Dernier jour, AAAA-MM-JJ ; aujourd'hui par défaut", required = false) String jusquA) {
        LocalDate aujourdhui = LocalDate.now(clock);
        LocalDate fin = Ecrits.lireJourPasse(jusquA, aujourdhui);
        List<BilanHebdoDto> semaines = bilans.semaines(athletes.de(tour), fin,
                Ecrits.fenetre(nbSemaines, SEMAINES_PAR_DEFAUT, SEMAINES_MAX)).stream()
                .dropWhile(BilanHebdoDto::estVide).toList();
        if (semaines.isEmpty()) return Resultat.lu("Rien d'enregistré sur la période.");
        List<BilanHebdoDto> entrainees = semaines.stream().filter(s -> s.entrainement().seances() > 0).toList();
        BilanHebdoDto derniere = semaines.getLast();
        String inachevee = derniere.dernierJour().equals(derniere.lundi().plusDays(6))
                ? ""
                : "\nLa dernière semaine s'arrête au " + derniere.dernierJour()
                        + " : ne compare pas ses totaux à ceux d'une semaine entière.";
        return Resultat.lu(Stream.of(tableau("Par semaine, « - » si rien n'est noté", COLONNES, semaines),
                tableau("Séries par muscle, un muscle secondaire comptant pour moitié", muscles(entrainees),
                        entrainees),
                records(semaines)).filter(partie -> !partie.isEmpty()).collect(joining("\n\n")) + inachevee);
    }

    private static List<Colonne> muscles(List<BilanHebdoDto> semaines) {
        return Stream.of(MuscleGroup.values())
                .filter(muscle -> semaines.stream().anyMatch(s -> series(s, muscle) != null))
                .map(muscle -> new Colonne(Ecrits.enClair(muscle), s -> series(s, muscle)))
                .toList();
    }

    private static String series(BilanHebdoDto semaine, MuscleGroup muscle) {
        Double series = semaine.entrainement().seriesParMuscle().get(muscle);
        return series == null || series == 0 ? null : Ecrits.dixieme(series).replace(",0", "");
    }

    private static String tableau(String titre, List<Colonne> colonnes, List<BilanHebdoDto> semaines) {
        List<Colonne> utiles = colonnes.stream()
                .filter(c -> semaines.stream().anyMatch(s -> c.valeur().apply(s) != null)).toList();
        if (utiles.isEmpty()) return "";
        List<String> lignes = new ArrayList<>();
        lignes.add(titre + " :");
        lignes.add("semaine du | " + utiles.stream().map(Colonne::nom).collect(joining(" | ")));
        for (BilanHebdoDto semaine : semaines) {
            lignes.add(semaine.lundi() + " | " + utiles.stream().map(c -> c.valeur().apply(semaine))
                    .map(valeur -> valeur == null ? ABSENT : valeur).collect(joining(" | ")));
        }
        return String.join("\n", lignes);
    }

    private static String records(List<BilanHebdoDto> semaines) {
        String lignes = semaines.stream().filter(s -> !s.entrainement().records().isEmpty())
                .map(s -> s.lundi() + " : " + s.entrainement().records().stream().map(BilanTools::record)
                        .collect(joining(" ; ")))
                .collect(joining("\n"));
        return lignes.isEmpty() ? "" : "Records de force estimée battus :\n" + lignes;
    }

    private static String record(Record battu) {
        return battu.exercice() + ", " + EcritureSeance.charge(battu.reps(), battu.poids());
    }

    private static String positif(double valeur) {
        return valeur == 0 ? null : Ecrits.entier(valeur);
    }

    private static String entier(Double valeur) {
        return valeur == null ? null : Ecrits.entier(valeur);
    }

    private static String dixieme(Double valeur) {
        return valeur == null ? null : Ecrits.dixieme(valeur);
    }

    private record Colonne(String nom, Function<BilanHebdoDto, String> valeur) {
    }
}
