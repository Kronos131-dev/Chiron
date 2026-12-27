package com.kronos.chiron.stats.service.impl;

import java.time.Clock;
import java.time.Duration;

import com.kronos.chiron.stats.dto.BodyCompositionPointDto;
import com.kronos.chiron.stats.dto.BodyCompositionStatsDto;
import com.kronos.chiron.stats.dto.BodyweightPointDto;
import com.kronos.chiron.stats.dto.BodyweightStatsDto;
import com.kronos.chiron.stats.dto.ExerciseListItemDto;
import com.kronos.chiron.stats.dto.ExerciseProgressPointDto;
import com.kronos.chiron.stats.dto.JourSemaineDto;
import com.kronos.chiron.stats.dto.MuscleStatDto;
import com.kronos.chiron.stats.dto.MuscleStatsDto;
import com.kronos.chiron.stats.dto.NutritionPointDto;
import com.kronos.chiron.stats.dto.NutritionStatsDto;
import com.kronos.chiron.stats.dto.SeanceDuJourDto;
import com.kronos.chiron.stats.dto.SemaineDto;
import com.kronos.chiron.stats.dto.StatsOverviewDto;
import com.kronos.chiron.stats.dto.WeeklyVolumePointDto;
import com.kronos.chiron.stats.service.StatsService;

import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.service.EffortMusculaire;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.seance.persistence.SeancePassee;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.seance.service.DureeSeance;
import com.kronos.chiron.seance.service.Soulevement;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.performance.service.PerformanceService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.visbody.model.BodyCompositionRecord;
import com.kronos.chiron.visbody.persistence.BodyCompositionRecordRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.time.temporal.WeekFields;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class StatsServiceImpl implements StatsService {

    private static final DateTimeFormatter LABEL = DateTimeFormatter.ofPattern("dd/MM");
    private static final WeekFields ISO = WeekFields.ISO;

    private final SeanceRepository seanceRepository;
    private final PerformanceService performanceService;
    private final JournalAlimentaireService journalAlimentaire;
    private final PeseeService peseeService;
    private final BodyCompositionRecordRepository bodyCompositionRepo;
    private final UtilisateurRepository utilisateurRepository;
    private final DureeCompteeService dureeCompteeService;

    private final Clock clock;
    @Transactional(readOnly = true)
    @Override
    public StatsOverviewDto getOverview(String username) {
        List<SeancePassee> passees = seanceRepository.findPassees(username);
        List<LocalDateTime> debuts = passees.stream().map(SeancePassee::getDebut).filter(Objects::nonNull).toList();
        LocalDateTime now = LocalDateTime.now(clock);
        LocalDate today = now.toLocalDate();
        LocalDate lundi = today.with(ISO.dayOfWeek(), 1);

        long seances30 = debuts.stream().filter(debut -> debut.isAfter(now.minusDays(30))).count();
        double tonnageSemaine = seancesEntre(username, lundi, lundi.plusWeeks(1)).stream()
                .mapToDouble(this::sessionTonnage)
                .sum();
        int streak = computeWeekStreak(debuts, today);

        PerformanceSummaryDto perf = performanceService.getSummary(username);

        OptionalDouble dureeMoyenne = passees.stream()
                .flatMap(passee -> DureeSeance.entre(passee.getDebut(), passee.getFin(), passee::getDuCardio).stream())
                .mapToLong(Duration::toMinutes)
                .filter(minutes -> minutes > 0)
                .average();
        Double dureeMoyenneMin = dureeMoyenne.isPresent() ? round1(dureeMoyenne.getAsDouble()) : null;

        return new StatsOverviewDto(
                (int) seances30,
                passees.size(),
                round1(tonnageSemaine),
                streak,
                perf.getPoidsCorps(),
                perf.getOverallTier(),
                perf.getOverallTierLevel(),
                perf.getOverallTierCategorie(),
                dureeMoyenneMin);
    }

    @Transactional(readOnly = true)
    @Override
    public SemaineDto getSemaine(String username) {
        Optional<Utilisateur> athlete = utilisateurRepository.findByUsername(username);
        LocalDate aujourdHui = LocalDate.now(clock);
        LocalDate lundi = aujourdHui.with(ISO.dayOfWeek(), 1);
        List<Seance> sessions = seancesEntre(username, lundi.minusWeeks(1), lundi.plusWeeks(1));

        Map<Long, DureeSeanceDto> durees = dureeCompteeService.parSeance(username, sessions);
        List<JourSemaineDto> jours = joursDepuis(lundi, sessions, durees);

        return new SemaineDto(
                aujourdHui,
                athlete.map(Utilisateur::getFrequenceVisee).orElse(null),
                jours.stream().mapToInt(jour -> jour.seances().size()).sum(),
                round1(jours.stream().mapToDouble(JourSemaineDto::tonnage).sum()),
                computeWeekStreak(seanceRepository.findDebuts(username), aujourdHui),
                jours,
                joursDepuis(lundi.minusWeeks(1), sessions, durees));
    }

    private List<JourSemaineDto> joursDepuis(LocalDate lundi, List<Seance> sessions,
            Map<Long, DureeSeanceDto> durees) {
        return IntStream.range(0, 7)
                .mapToObj(lundi::plusDays)
                .map(jour -> jourSemaine(jour, sessions, durees))
                .toList();
    }

    private JourSemaineDto jourSemaine(LocalDate jour, List<Seance> sessions,
            Map<Long, DureeSeanceDto> durees) {
        List<SeanceDuJourDto> seances = sessions.stream()
                .filter(s -> s.getStartTime() != null && s.getStartTime().toLocalDate().equals(jour))
                .filter(s -> !s.getExercices().isEmpty())
                .sorted(Comparator.comparing(Seance::getStartTime))
                .map(s -> seanceDuJour(s, durees.get(s.getId())))
                .toList();
        double tonnage = seances.stream().mapToDouble(SeanceDuJourDto::tonnage).sum();
        return new JourSemaineDto(jour, round1(tonnage), seances);
    }

    private SeanceDuJourDto seanceDuJour(Seance seance, DureeSeanceDto duree) {
        return new SeanceDuJourDto(
                seance.getId(),
                seance.getTitre(),
                round1(sessionTonnage(seance)),
                sessionSeriesCount(seance),
                duree == null ? null : duree.minutes(),
                EffortMusculaire.musclesSollicites(seance.getExercices()));
    }

    @Transactional(readOnly = true)
    @Override
    public List<WeeklyVolumePointDto> getWeeklyVolume(String username, int weeks) {
        int n = Math.min(Math.max(weeks, 1), 52);
        LocalDate monday = LocalDate.now(clock).with(ISO.dayOfWeek(), 1);
        List<Seance> sessions = seancesEntre(username, monday.minusWeeks(n - 1L), monday.plusWeeks(1));

        List<WeeklyVolumePointDto> result = new ArrayList<>();
        for (int i = n - 1; i >= 0; i--) {
            LocalDate weekStart = monday.minusWeeks(i);
            LocalDate weekEnd = weekStart.plusDays(6);
            double tonnage = 0;
            int nbSeances = 0;
            int nbSeries = 0;
            double dureeSum = 0;
            int dureeCount = 0;
            for (Seance s : sessions) {
                LocalDate d = s.getStartTime().toLocalDate();
                if (d.isBefore(weekStart) || d.isAfter(weekEnd)) continue;
                nbSeances++;
                tonnage += sessionTonnage(s);
                nbSeries += sessionSeriesCount(s);
                Double dm = sessionDurationMin(s);
                if (dm != null) {
                    dureeSum += dm;
                    dureeCount++;
                }
            }
            Double dureeMoyenneMin = dureeCount > 0 ? round1(dureeSum / dureeCount) : null;
            result.add(new WeeklyVolumePointDto(
                    weekStart, weekStart.format(LABEL), round1(tonnage), nbSeances, nbSeries, dureeMoyenneMin));
        }
        return result;
    }

    @Transactional(readOnly = true)
    @Override
    public MuscleStatsDto getMuscleStats(String username, int days) {
        int n = Math.min(Math.max(days, 1), 365);
        LocalDateTime since = LocalDateTime.now(clock).minusDays(n);
        List<Seance> sessions = seanceRepository.findFaitesDepuis(username, since);

        Map<MuscleGroup, double[]> tonnageAndSeries = new EnumMap<>(MuscleGroup.class);
        Set<MuscleGroup> sollicites = EnumSet.noneOf(MuscleGroup.class);
        Map<MuscleGroup, Set<Long>> seancesByMuscle = new EnumMap<>(MuscleGroup.class);

        for (Seance s : sessions) {
            sollicites.addAll(EffortMusculaire.seriesParMuscle(s.getExercices()).keySet());
            for (Exercice e : s.getExercices()) {
                MuscleGroup mg = (e.getDefinition() != null) ? e.getDefinition().getMusclePrincipal() : null;
                if (mg == null) continue;
                double[] acc = tonnageAndSeries.computeIfAbsent(mg, k -> new double[2]);
                acc[0] += Soulevement.tonnage(e);
                acc[1] += e.getSeries().size();
                seancesByMuscle.computeIfAbsent(mg, k -> new java.util.HashSet<>()).add(s.getId());
            }
        }

        List<MuscleStatDto> muscles = new ArrayList<>();
        for (Map.Entry<MuscleGroup, double[]> entry : tonnageAndSeries.entrySet()) {
            muscles.add(new MuscleStatDto(
                    entry.getKey().name(),
                    round1(entry.getValue()[0]),
                    (int) entry.getValue()[1],
                    seancesByMuscle.getOrDefault(entry.getKey(), Set.of()).size()));
        }
        muscles.sort(Comparator.comparingDouble(MuscleStatDto::tonnage).reversed());

        List<String> negliges = new ArrayList<>();
        for (MuscleGroup mg : MuscleGroup.values()) {
            if (mg == MuscleGroup.CARDIO) continue;
            if (!sollicites.contains(mg)) negliges.add(mg.name());
        }

        return new MuscleStatsDto(muscles, negliges);
    }

    @Transactional(readOnly = true)
    @Override
    public List<ExerciseListItemDto> getExerciseList(String username) {
        List<Seance> sessions = realSessions(username);
        Map<String, ExerciseAcc> parExercice = new LinkedHashMap<>();

        for (Seance s : sessions) {
            if (s.getStartTime() == null) continue;
            LocalDate date = s.getStartTime().toLocalDate();
            for (Exercice e : s.getExercices()) {
                if (e.getNom() == null || e.getNom().isBlank()) continue;
                ExerciseAcc acc = parExercice.computeIfAbsent(identite(e), k -> new ExerciseAcc(e.getNom().trim()));
                acc.seances.add(s.getId());
                if (acc.derniere == null || date.isAfter(acc.derniere)) acc.derniere = date;
            }
        }

        List<ExerciseListItemDto> result = new ArrayList<>();
        for (ExerciseAcc acc : parExercice.values()) {
            result.add(new ExerciseListItemDto(acc.nom, acc.seances.size(), acc.derniere));
        }
        result.sort(Comparator.comparingInt(ExerciseListItemDto::nbSeances).reversed()
                .thenComparing(ExerciseListItemDto::nom, String.CASE_INSENSITIVE_ORDER));
        return result;
    }

    @Transactional(readOnly = true)
    @Override
    public List<ExerciseProgressPointDto> getExerciseProgress(String username, String nom) {
        if (nom == null || nom.isBlank()) return List.of();
        List<Seance> sessions = realSessions(username);
        Set<String> cibles = identitesPortantLeNom(sessions, nom.trim());

        // WHY: sessions arrive trié décroissant ; la progression se lit en ordre chronologique.
        List<Seance> chronological = new ArrayList<>(sessions);
        chronological.sort(Comparator.comparing(Seance::getStartTime,
                Comparator.nullsLast(Comparator.naturalOrder())));

        int reference = facteurDuDernier(chronological, cibles);
        List<ExerciseProgressPointDto> points = new ArrayList<>();
        for (Seance s : chronological) {
            if (s.getStartTime() == null) continue;
            double chargeMax = 0, e1rm = 0, volume = 0;
            boolean found = false;
            Long salleId = null;
            for (Exercice e : s.getExercices()) {
                if (e.getNom() == null || !cibles.contains(identite(e))) continue;
                found = true;
                if (Soulevement.changeSelonLaSalle(e)) salleId = s.getSalleId();
                chargeMax = Math.max(chargeMax, Soulevement.meilleur(e, reference, Serie::getPoids));
                e1rm = Math.max(e1rm, Soulevement.meilleur1Rm(e, reference));
                volume += Soulevement.tonnage(e);
            }
            if (found) {
                points.add(new ExerciseProgressPointDto(
                        s.getStartTime().toLocalDate(), round1(chargeMax), round1(e1rm), round1(volume), salleId));
            }
        }
        return points;
    }

    @Transactional(readOnly = true)
    @Override
    public NutritionStatsDto getNutrition(String username, int days) {
        int n = Math.min(Math.max(days, 1), 365);
        LocalDate end = LocalDate.now(clock);
        LocalDate start = end.minusDays(n - 1L);
        List<NutritionPointDto> jours = journalAlimentaire.bilans(username, start, end).stream()
                .filter(b -> b.total() != null)
                .map(b -> point(b.jour(), b.total(), b.objectif()))
                .toList();

        double sumK = 0, sumP = 0, sumG = 0, sumL = 0, sumT = 0;
        int nK = 0, nT = 0;
        for (NutritionPointDto j : joursComplets(jours, end)) {
            if (j.kcal() != null) {
                sumK += j.kcal();
                sumP += orZero(j.proteines());
                sumG += orZero(j.glucides());
                sumL += orZero(j.lipides());
                nK++;
            }
            if (j.targetKcal() != null) {
                sumT += j.targetKcal();
                nT++;
            }
        }

        return new NutritionStatsDto(
                true, jours,
                nK > 0 ? round1(sumK / nK) : null,
                nK > 0 ? round1(sumP / nK) : null,
                nK > 0 ? round1(sumG / nK) : null,
                nK > 0 ? round1(sumL / nK) : null,
                nT > 0 ? round1(sumT / nT) : null);
    }

    @Transactional(readOnly = true)
    @Override
    public BodyweightStatsDto getBodyweight(String username, int days) {
        int n = Math.min(Math.max(days, 1), 730);
        LocalDate end = LocalDate.now(clock);
        LocalDate start = end.minusDays(n - 1L);
        return new BodyweightStatsDto(true, peseeService.entre(username, start, end).stream()
                .map(p -> new BodyweightPointDto(p.jour(), p.poidsKg())).toList());
    }

    private static List<NutritionPointDto> joursComplets(List<NutritionPointDto> jours, LocalDate aujourdHui) {
        List<NutritionPointDto> passes = jours.stream().filter(j -> j.date().isBefore(aujourdHui)).toList();
        return passes.isEmpty() ? jours : passes;
    }

    private NutritionPointDto point(LocalDate jour, MacrosDto total, MacrosDto objectif) {
        return new NutritionPointDto(jour, total.kcal(), total.proteines(), total.glucides(), total.lipides(),
                total.fibres(), objectif == null ? null : objectif.kcal(), objectif, null);
    }

    @Transactional(readOnly = true)
    @Override
    public BodyCompositionStatsDto getBodyComposition(String username, int days) {
        int n = Math.min(Math.max(days, 1), 1825);
        Optional<Utilisateur> user = utilisateurRepository.findByUsername(username);
        if (user.isEmpty()) return BodyCompositionStatsDto.empty();

        LocalDateTime since = LocalDateTime.now(clock).minusDays(n);
        List<BodyCompositionRecord> records = bodyCompositionRepo
                .findByUtilisateurAndMesureLeAfterOrderByMesureLeAsc(user.get(), since);
        if (records.isEmpty()) return BodyCompositionStatsDto.empty();

        List<BodyCompositionPointDto> points = new ArrayList<>();
        for (BodyCompositionRecord r : records) {
            points.add(new BodyCompositionPointDto(
                    r.getMesureLe().toLocalDate(),
                    r.getNote(),
                    r.getPoids(), r.getMasseMusculaire(), r.getMms(), r.getMgc(), r.getMmc(),
                    r.getTgcPct(), r.getImc(), r.getRth(), r.getMbKcal(), r.getAgeMetabolique(),
                    r.getGraisseViscerale(), r.getEauTotale(), r.getEauIntra(), r.getEauExtra(),
                    r.getRatioEcwTbw(), r.getMasseProteine(), r.getSelInorganique(),
                    r.getMgcBrasGauche(), r.getMgcBrasDroit(), r.getMgcTronc(),
                    r.getMgcJambeGauche(), r.getMgcJambeDroite(),
                    r.getMuscleBrasGauche(), r.getMuscleBrasDroit(), r.getMuscleTronc(),
                    r.getMuscleJambeGauche(), r.getMuscleJambeDroite()));
        }
        return new BodyCompositionStatsDto(true, points);
    }

    private List<Seance> realSessions(String username) {
        return seanceRepository.findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(username);
    }

    private List<Seance> seancesEntre(String username, LocalDate debut, LocalDate finExclue) {
        return seanceRepository.findJournalEntre(username, debut.atStartOfDay(), finExclue.atStartOfDay());
    }

    private double sessionTonnage(Seance s) {
        double t = 0;
        for (Exercice e : s.getExercices())
            t += Soulevement.tonnage(e);
        return t;
    }

    private int sessionSeriesCount(Seance s) {
        int c = 0;
        for (Exercice e : s.getExercices())
            c += e.getSeries().size();
        return c;
    }

    private Double sessionDurationMin(Seance s) {
        return DureeSeance.de(s).map(Duration::toMinutes).filter(min -> min > 0).map(Long::doubleValue).orElse(null);
    }

    private int computeWeekStreak(List<LocalDateTime> debuts, LocalDate today) {
        Set<String> weeks = debuts.stream().map(debut -> weekKey(debut.toLocalDate())).collect(Collectors.toSet());
        int streak = 0;
        LocalDate cursor = weeks.contains(weekKey(today)) ? today : today.minusWeeks(1);
        while (weeks.contains(weekKey(cursor))) {
            streak++;
            cursor = cursor.minusWeeks(1);
        }
        return streak;
    }

    private String weekKey(LocalDate d) {
        return d.get(ISO.weekBasedYear()) + "-" + d.get(ISO.weekOfWeekBasedYear());
    }

    private double round1(double v) {
        return Math.round(v * 10.0) / 10.0;
    }

    private double orZero(Double v) {
        return v == null ? 0.0 : v;
    }

    private static int facteurDuDernier(List<Seance> chronologique, Set<String> cibles) {
        return chronologique.stream()
                .flatMap(s -> s.getExercices().stream())
                .filter(e -> e.getNom() != null && cibles.contains(identite(e)))
                .reduce((avant, apres) -> apres)
                .map(Soulevement::facteur)
                .orElse(1);
    }

    private static String identite(Exercice e) {
        return e.getDefinition() != null ? "#" + e.getDefinition().getId() : e.getNom().trim().toLowerCase();
    }

    private static Set<String> identitesPortantLeNom(List<Seance> sessions, String nom) {
        return sessions.stream()
                .flatMap(s -> s.getExercices().stream())
                .filter(e -> e.getNom() != null && e.getNom().trim().equalsIgnoreCase(nom))
                .map(StatsServiceImpl::identite)
                .collect(Collectors.toSet());
    }

    private static final class ExerciseAcc {
        final String nom;
        final Set<Long> seances = new java.util.HashSet<>();
        LocalDate derniere;
        ExerciseAcc(String nom) {
            this.nom = nom;
        }
    }
}
