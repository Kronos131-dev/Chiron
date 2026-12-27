package com.kronos.chiron.stats.service.impl;

import com.kronos.chiron.exercice.service.EffortMusculaire;
import com.kronos.chiron.journalier.dto.EtatDuJourDto;
import com.kronos.chiron.journalier.service.RecoveryService;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.sante.model.SanteJour;
import com.kronos.chiron.sante.model.SanteSommeil;
import com.kronos.chiron.sante.persistence.SanteJourRepository;
import com.kronos.chiron.sante.persistence.SanteSommeilRepository;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.seance.service.ProgressionExercice;
import com.kronos.chiron.seance.service.ProgressionExercice.Sommet;
import com.kronos.chiron.seance.service.Soulevement;
import com.kronos.chiron.stats.dto.BilanHebdoDto;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Entrainement;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Forme;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Nutrition;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Record;
import com.kronos.chiron.stats.dto.ComparaisonHebdoDto;
import com.kronos.chiron.stats.service.BilanHebdoService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.Collection;
import java.util.Comparator;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Set;
import java.util.function.Function;
import java.util.stream.Stream;

import static java.time.temporal.TemporalAdjusters.previousOrSame;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

@Service
@RequiredArgsConstructor
public class BilanHebdoServiceImpl implements BilanHebdoService {

    private static final int SEMAINES_MAX = 52;

    private final SeanceRepository seances;
    private final ExerciceRepository passages;
    private final JournalAlimentaireService journal;
    private final PeseeService pesees;
    private final RecoveryService ressentis;
    private final SanteJourRepository mesures;
    private final SanteSommeilRepository nuits;
    private final DureeCompteeService durees;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public List<BilanHebdoDto> semaines(Utilisateur athlete, LocalDate dernierJour, int nbSemaines) {
        LocalDate debut = lundi(dernierJour).minusWeeks(Math.clamp(nbSemaines, 1, SEMAINES_MAX) - 1L);
        String username = athlete.getUsername();
        List<Seance> faites = seances.findFaitesEntre(username, debut.atStartOfDay(),
                dernierJour.plusDays(1).atStartOfDay()).reversed();
        Map<LocalDate, List<Seance>> entrainements = parSemaine(faites, s -> s.getStartTime().toLocalDate());
        Map<Long, DureeSeanceDto> comptees = durees.parSeance(username, faites);
        Map<LocalDate, List<Record>> records = records(username, faites, debut);
        Map<LocalDate, List<BilanDuJourDto>> repas = parSemaine(joursNotes(username, debut, dernierJour),
                BilanDuJourDto::jour);
        Map<LocalDate, List<PeseeDto>> poids = parSemaine(pesees.entre(username, debut, dernierJour),
                PeseeDto::jour);
        Map<LocalDate, List<EtatDuJourDto>> etats = parSemaine(ressentis.entre(athlete, debut, dernierJour),
                EtatDuJourDto::date);
        Map<LocalDate, List<SanteJour>> jours = parSemaine(
                mesures.findByUtilisateurAndDateBetweenOrderByDateAsc(athlete, debut, dernierJour),
                SanteJour::getDate);
        Map<LocalDate, List<SanteSommeil>> sommeils = parSemaine(
                nuits.findByUtilisateurAndDateBetweenOrderByDebutAsc(athlete, debut, dernierJour),
                SanteSommeil::getDate);
        return Stream.iterate(debut, lundi -> !lundi.isAfter(dernierJour), lundi -> lundi.plusWeeks(1))
                .map(lundi -> new BilanHebdoDto(lundi, finDeSemaine(lundi, dernierJour),
                        entrainement(entrainements.getOrDefault(lundi, List.of()),
                                records.getOrDefault(lundi, List.of()), comptees),
                        nutrition(repas.getOrDefault(lundi, List.of())),
                        forme(etats.getOrDefault(lundi, List.of()), jours.getOrDefault(lundi, List.of()),
                                sommeils.getOrDefault(lundi, List.of())),
                        moyenne(poids.getOrDefault(lundi, List.of()), PeseeDto::poidsKg)))
                .toList();
    }

    // WHY: seule une semaine finie se compare à la précédente. Celle en cours paraîtrait toujours en baisse.
    @Transactional(readOnly = true)
    @Override
    public ComparaisonHebdoDto comparer(Utilisateur athlete, LocalDate semaine) {
        LocalDate derniereFinie = lundi(LocalDate.now(clock)).minusWeeks(1);
        LocalDate lundi = semaine == null || semaine.isAfter(derniereFinie) ? derniereFinie : lundi(semaine);
        List<BilanHebdoDto> deux = semaines(athlete, lundi.plusDays(6), 2);
        return new ComparaisonHebdoDto(deux.getLast(), deux.getFirst());
    }

    // WHY: la journée en cours n'a pas encore tous ses repas. La compter ferait baisser la moyenne chaque
    // matin.
    private List<BilanDuJourDto> joursNotes(String username, LocalDate debut, LocalDate fin) {
        LocalDate hier = LocalDate.now(clock).minusDays(1);
        LocalDate dernier = fin.isAfter(hier) ? hier : fin;
        if (dernier.isBefore(debut)) return List.of();
        return journal.bilans(username, debut, dernier).stream().filter(b -> b.total() != null).toList();
    }

    private static Entrainement entrainement(List<Seance> faites, List<Record> records,
            Map<Long, DureeSeanceDto> durees) {
        List<Exercice> exercices = faites.stream().flatMap(s -> s.getExercices().stream()).toList();
        List<Serie> series = exercices.stream().flatMap(e -> e.getSeries().stream()).toList();
        return new Entrainement(faites.size(), series.size(), minutes(faites, durees),
                exercices.stream().mapToDouble(Soulevement::tonnage).sum(),
                series.stream().map(Serie::getDistanceM).filter(Objects::nonNull).mapToDouble(m -> m / 1000).sum(),
                EffortMusculaire.seriesParMuscle(exercices), records);
    }

    private static long minutes(List<Seance> faites, Map<Long, DureeSeanceDto> durees) {
        return faites.stream().map(seance -> durees.get(seance.getId())).filter(Objects::nonNull)
                .mapToLong(DureeSeanceDto::minutes).sum();
    }

    // WHY: la toute première fois sur un exercice n'est pas un record, sinon chaque nouveauté en serait un.
    // Une machine découverte dans une autre salle est une première fois, elle aussi.
    private Map<LocalDate, List<Record>> records(String username, List<Seance> chronologiques, LocalDate debut) {
        List<Exercice> pratiques = chronologiques.stream().flatMap(s -> s.getExercices().stream())
                .filter(e -> e.getDefinition() != null).toList();
        if (pratiques.isEmpty()) return Map.of();
        Map<Terrain, Double> sommets = sommetsAvant(username, pratiques, debut);
        Map<LocalDate, Map<Long, Record>> battus = new HashMap<>();
        for (Seance seance : chronologiques) {
            for (Exercice exercice : seance.getExercices()) {
                if (exercice.getDefinition() == null) continue;
                Sommet sommet = ProgressionExercice.record(List.of(exercice)).orElse(null);
                if (sommet == null) continue;
                Long id = exercice.getDefinition().getId();
                Terrain terrain = new Terrain(id,
                        Soulevement.changeSelonLaSalle(exercice) ? seance.getSalleId() : null);
                double effort = sommet.unRepMax() * Soulevement.facteur(exercice);
                Double ancien = sommets.get(terrain);
                if (ancien != null && effort <= ancien) continue;
                sommets.put(terrain, effort);
                if (ancien == null) continue;
                battus.computeIfAbsent(lundi(seance.getStartTime().toLocalDate()), l -> new LinkedHashMap<>())
                        .put(id, new Record(EcritureSeance.nom(exercice), sommet.serie().getNombreReps(),
                                sommet.serie().getPoids()));
            }
        }
        return battus.entrySet().stream()
                .collect(toMap(Map.Entry::getKey, e -> List.copyOf(e.getValue().values())));
    }

    private Map<Terrain, Double> sommetsAvant(String username, List<Exercice> pratiques, LocalDate debut) {
        Set<Long> definitions = pratiques.stream().map(e -> e.getDefinition().getId()).collect(toSet());
        Set<Long> propresALaSalle = pratiques.stream().filter(Soulevement::changeSelonLaSalle)
                .map(e -> e.getDefinition().getId()).collect(toSet());
        Map<Terrain, Double> sommets = new HashMap<>();
        passages.findMeilleuresSeries(username, definitions, debut.atStartOfDay()).stream()
                .filter(s -> s.getCharges() > 0)
                .forEach(s -> sommets.merge(
                        new Terrain(s.getDefinitionId(),
                                propresALaSalle.contains(s.getDefinitionId()) ? s.getSalleId() : null),
                        Soulevement.unRepMax(s.getPoids(), s.getReps())
                                * Soulevement.facteur(s.getCharges(), s.isUnilateral()),
                        Math::max));
        return sommets;
    }

    private record Terrain(Long definitionId, Long salleId) {
    }

    private static Nutrition nutrition(List<BilanDuJourDto> jours) {
        List<MacrosDto> cibles = jours.stream().map(BilanDuJourDto::objectif).filter(Objects::nonNull).toList();
        return new Nutrition(jours.size(), moyenne(jours, b -> b.total().kcal()),
                moyenne(jours, b -> b.total().proteines()), moyenne(cibles, MacrosDto::kcal),
                moyenne(cibles, MacrosDto::proteines));
    }

    private static Forme forme(List<EtatDuJourDto> etats, List<SanteJour> jours, List<SanteSommeil> sommeils) {
        List<Double> charges = jours.stream().map(SanteJour::getChargeCardio).filter(Objects::nonNull).toList();
        return new Forme(sommeil(etats, sommeils), moyenne(jours, j -> enDecimal(j.getFcRepos())),
                moyenne(jours, SanteJour::getVfcMs), moyenne(jours, j -> enDecimal(j.getPas())),
                charges.isEmpty() ? null : charges.stream().mapToDouble(Double::doubleValue).sum(),
                moyenne(etats, e -> enDecimal(e.energie())), moyenne(etats, e -> enDecimal(e.fatigue())),
                moyenne(etats, e -> enDecimal(e.courbatures())));
    }

    private static Double sommeil(List<EtatDuJourDto> etats, List<SanteSommeil> sommeils) {
        Map<LocalDate, Double> heures = etats.stream().filter(e -> e.sommeilHeures() != null)
                .collect(toMap(EtatDuJourDto::date, EtatDuJourDto::sommeilHeures, Math::max));
        sommeils.stream().filter(n -> !n.isSieste() && n.getMinutesEndormi() != null)
                .collect(groupingBy(SanteSommeil::getDate))
                .forEach((jour, nuitees) -> heures.put(jour, nuitees.stream()
                        .max(Comparator.comparing(SanteSommeil::getMinutesEndormi)).orElseThrow()
                        .getMinutesEndormi() / 60.0));
        return moyenne(heures.values(), Function.identity());
    }

    private static <T> Double moyenne(Collection<T> elements, Function<T, Double> mesure) {
        var moyenne = elements.stream().map(mesure).filter(Objects::nonNull).mapToDouble(Double::doubleValue)
                .average();
        return moyenne.isPresent() ? moyenne.getAsDouble() : null;
    }

    private static Double enDecimal(Integer valeur) {
        return valeur == null ? null : valeur.doubleValue();
    }

    private static <T> Map<LocalDate, List<T>> parSemaine(List<T> elements, Function<T, LocalDate> jour) {
        return elements.stream().collect(groupingBy(element -> lundi(jour.apply(element))));
    }

    private static LocalDate lundi(LocalDate jour) {
        return jour.with(previousOrSame(DayOfWeek.MONDAY));
    }

    private static LocalDate finDeSemaine(LocalDate lundi, LocalDate dernierJour) {
        LocalDate dimanche = lundi.plusDays(6);
        return dimanche.isAfter(dernierJour) ? dernierJour : dimanche;
    }
}
