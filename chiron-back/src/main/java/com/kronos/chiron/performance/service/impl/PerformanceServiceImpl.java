package com.kronos.chiron.performance.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;

import com.kronos.chiron.performance.service.PerformanceService;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import com.kronos.chiron.performance.dto.ExercisePerformanceDto;
import com.kronos.chiron.performance.dto.PerformanceRecordDto;
import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.performance.service.ScoreDots;
import com.kronos.chiron.seance.model.ExerciseType;
import com.kronos.chiron.seance.service.Soulevement;
import com.kronos.chiron.performance.model.PerformanceRecord;
import com.kronos.chiron.performance.model.PerformanceTier;
import com.kronos.chiron.utilisateur.model.Sexe;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.performance.persistence.PerformanceRecordRepository;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class PerformanceServiceImpl implements PerformanceService {

    // WHY: borne de vraisemblance, pas de réglage. Le record du monde du 5 000 m tourne autour
    // de 23,8 km/h et celui du 10 km sur route autour de 22,7 : au-delà, ce n'est plus une
    // course, c'est un chrono saisi en minutes dans un champ qui attend des secondes.
    private static final double VITESSE_MAX_KMH = 25.0;

    private final PerformanceRecordRepository performanceRecordRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final PeseeService peseeService;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public PerformanceSummaryDto getSummary(String username) {
        Utilisateur user = findUser(username);
        Double poidsCorps = user.getPoidsCorps();
        Sexe sexe = user.getSexe();

        List<ExercisePerformanceDto> exercises = buildAllExerciseDtos(user.getId(), poidsCorps, sexe);

        PerformanceTier overall = computeOverallTier(exercises);

        return PerformanceSummaryDto.builder()
                .overallTier(overall.getNom())
                .overallTierLevel(overall.getLevel())
                .overallTierCategorie(overall.getCategorie())
                .poidsCorps(poidsCorps)
                .sexe(sexe != null ? sexe.name() : null)
                .exercises(exercises)
                .build();
    }

    @Transactional(readOnly = true)
    @Override
    public Map<Long, PerformanceTier> getPaliers(Collection<Utilisateur> athletes) {
        if (athletes.isEmpty()) return Map.of();
        Map<Long, List<PerformanceRecord>> derniers = performanceRecordRepository
                .findLatestPerExerciseTypeForUsers(athletes.stream().map(Utilisateur::getId).toList())
                .stream()
                .collect(Collectors.groupingBy(record -> record.getUtilisateur().getId()));
        return athletes.stream().collect(Collectors.toMap(Utilisateur::getId,
                athlete -> computeOverallTier(buildAllExerciseDtos(
                        derniers.getOrDefault(athlete.getId(), List.of()), athlete.getPoidsCorps(),
                        athlete.getSexe()))));
    }

    @Transactional
    @Override
    public PerformanceSummaryDto addRecord(String username, PerformanceRecordDto dto) {
        Utilisateur user = findUser(username);
        ExerciseType type = parseExerciseType(dto.getExerciseType());
        Double poidsCorps = user.getPoidsCorps();
        Sexe sexe = user.getSexe();

        PerformanceRecord record = type.isCourse()
                ? nouvelleCourse(user, type, dto, poidsCorps)
                : nouvelleCharge(user, type, dto, poidsCorps, sexe);

        performanceRecordRepository.saveAndFlush(record);

        List<ExercisePerformanceDto> exercises = buildAllExerciseDtos(user.getId(), poidsCorps, sexe);

        PerformanceTier overall = computeOverallTier(exercises);

        return PerformanceSummaryDto.builder()
                .overallTier(overall.getNom())
                .overallTierLevel(overall.getLevel())
                .overallTierCategorie(overall.getCategorie())
                .poidsCorps(poidsCorps)
                .sexe(sexe != null ? sexe.name() : null)
                .exercises(exercises)
                .build();
    }

    private PerformanceRecord nouvelleCharge(Utilisateur user, ExerciseType type, PerformanceRecordDto dto,
            Double poidsCorps, Sexe sexe) {
        if (dto.getPoids() == null) {
            throw badRequest("La charge soulevée doit être renseignée.");
        }
        if (dto.getNombreReps() == null || dto.getNombreReps() < 1 || dto.getNombreReps() > 36) {
            throw badRequest("Le nombre de répétitions doit être entre 1 et 36.");
        }

        double rm1 = calculateRm1(type, dto.getPoids(), dto.getNombreReps(), poidsCorps);
        Double score = (poidsCorps != null && poidsCorps > 0) ? round2(ScoreDots.score(rm1, poidsCorps, sexe)) : null;

        return PerformanceRecord.builder()
                .utilisateur(user)
                .exerciseType(type)
                .poids(dto.getPoids())
                .nombreReps(dto.getNombreReps())
                .rm1Estime(rm1)
                .ratioPerformance(score)
                .poidsCorporel(poidsCorps)
                .build();
    }

    // WHY: le palier d'une course ne dépend pas du poids de corps — un chrono se suffit à
    // lui-même. La vitesse moyenne tient donc lieu de ratio, et le classement fonctionne même
    // pour un athlète qui n'a jamais renseigné sa masse.
    private PerformanceRecord nouvelleCourse(Utilisateur user, ExerciseType type, PerformanceRecordDto dto,
            Double poidsCorps) {
        Integer temps = dto.getTempsSecondes();
        if (temps == null || temps <= 0) {
            throw badRequest("Le temps de course doit être renseigné, en secondes.");
        }

        double vitesse = type.vitesseKmh(temps);
        if (vitesse > VITESSE_MAX_KMH) {
            throw badRequest("Ce chrono dépasse le record du monde de la distance : vérifie la saisie.");
        }

        return PerformanceRecord.builder()
                .utilisateur(user)
                .exerciseType(type)
                .tempsSecondes(temps)
                .ratioPerformance(round2(vitesse))
                .poidsCorporel(poidsCorps)
                .build();
    }

    @Transactional
    @Override
    public PerformanceSummaryDto updateBodyweight(String username, Double poidsCorps) {
        Utilisateur user = findUser(username);
        peseeService.peser(user.getUsername(), new PeseeDto(LocalDate.now(clock), poidsCorps));
        return getSummary(username);
    }

    @Transactional(readOnly = true)
    @Override
    public List<ExercisePerformanceDto> getHistory(String username, String exerciseTypeName) {
        Utilisateur user = findUser(username);
        ExerciseType type = parseExerciseType(exerciseTypeName);
        Double poidsCorps = user.getPoidsCorps();
        Sexe sexe = user.getSexe();

        return performanceRecordRepository
                .findByUtilisateurIdAndExerciseTypeOrderByRecordedAtDesc(user.getId(), type)
                .stream()
                .map(r -> {
                    Double rm1 = rm1Courant(type, r, poidsCorps);
                    Double score = scoreCourant(type, r, rm1, poidsCorps, sexe);
                    return toDto(r, tierForRatio(type, score, sexe), rm1, score, type.seuilsPour(sexe));
                })
                .collect(Collectors.toList());
    }

    private List<ExercisePerformanceDto> buildAllExerciseDtos(Long userId, Double poidsCorps, Sexe sexe) {
        return buildAllExerciseDtos(performanceRecordRepository.findLatestPerExerciseTypeForUsers(List.of(userId)),
                poidsCorps, sexe);
    }

    private List<ExercisePerformanceDto> buildAllExerciseDtos(List<PerformanceRecord> latest, Double poidsCorps,
            Sexe sexe) {
        Map<ExerciseType, PerformanceRecord> latestByType = latest.stream()
                .collect(Collectors.toMap(PerformanceRecord::getExerciseType, r -> r));

        return Arrays.stream(ExerciseType.values())
                .map(type -> buildExerciseDto(Optional.ofNullable(latestByType.get(type)), type, poidsCorps, sexe))
                .collect(Collectors.toList());
    }

    private ExercisePerformanceDto buildExerciseDto(Optional<PerformanceRecord> best, ExerciseType type,
            Double poidsCorps, Sexe sexe) {
        double[] seuils = type.seuilsPour(sexe);
        if (best.isEmpty()) {
            PerformanceTier ephebe = PerformanceTier.EPHEBE;
            return ExercisePerformanceDto.builder()
                    .exerciseType(type.name())
                    .nom(type.getNom())
                    .distanceKm(type.getDistanceKm())
                    .tier(ephebe.getNom())
                    .tierLevel(ephebe.getLevel())
                    .tierCategorie(ephebe.getCategorie())
                    .seuils(seuils)
                    .build();
        }

        PerformanceRecord r = best.get();
        Double rm1 = rm1Courant(type, r, poidsCorps);
        Double currentScore = scoreCourant(type, r, rm1, poidsCorps, sexe);
        PerformanceTier tier = tierForRatio(type, currentScore, sexe);
        return toDto(r, tier, rm1, currentScore, seuils);
    }

    // WHY: le 1RM et le score DOTS sont recalculés à la lecture depuis charge, répétitions, poids
    // de corps courant et sexe afin que tout changement de masse corporelle, de sexe ou de formule
    // mette immédiatement les rangs existants à jour sans migration destructive.
    private Double rm1Courant(ExerciseType type, PerformanceRecord record, Double poidsCorps) {
        if (type.isCourse()) {
            return null;
        }
        if (record.getPoids() != null && record.getNombreReps() != null) {
            return calculateRm1(type, record.getPoids(), record.getNombreReps(), poidsCorps);
        }
        return record.getRm1Estime();
    }

    private Double scoreCourant(ExerciseType type, PerformanceRecord record, Double rm1, Double poidsCorps,
            Sexe sexe) {
        if (type.isCourse()) {
            return record.getRatioPerformance();
        }
        if (rm1 == null || poidsCorps == null || poidsCorps <= 0) {
            return null;
        }
        return round2(ScoreDots.score(rm1, poidsCorps, sexe));
    }

    private ExercisePerformanceDto toDto(PerformanceRecord r, PerformanceTier tier, Double rm1, Double score,
            double[] seuils) {
        return ExercisePerformanceDto.builder()
                .exerciseType(r.getExerciseType().name())
                .nom(r.getExerciseType().getNom())
                .poids(r.getPoids())
                .nombreReps(r.getNombreReps())
                .tempsSecondes(r.getTempsSecondes())
                .distanceKm(r.getExerciseType().getDistanceKm())
                .rm1Estime(rm1 != null ? round2(rm1) : null)
                .ratioPerformance(score)
                .poidsCorporel(r.getPoidsCorporel())
                .tier(tier.getNom())
                .tierLevel(tier.getLevel())
                .tierCategorie(tier.getCategorie())
                .seuils(seuils)
                .recordedAt(r.getRecordedAt())
                .build();
    }

    double calculateRm1(ExerciseType type, double poids, int reps, Double poidsCorps) {
        double effectiveWeight = (type.isBodyweightExercise() && poidsCorps != null)
                ? poids + poidsCorps
                : poids;
        return Soulevement.unRepMax(effectiveWeight, reps);
    }

    PerformanceTier tierForRatio(ExerciseType type, Double score) {
        return tierForRatio(type, score, null);
    }

    PerformanceTier tierForRatio(ExerciseType type, Double score, Sexe sexe) {
        if (score == null) return PerformanceTier.EPHEBE;

        double[] thresholds = type.seuilsPour(sexe);
        PerformanceTier[] tiers = {
                PerformanceTier.ARGONAUTE,
                PerformanceTier.HOPLITE,
                PerformanceTier.MYRMIDON,
                PerformanceTier.SPARTIATE,
                PerformanceTier.HEROS,
                PerformanceTier.DIEU,
                PerformanceTier.OLYMPIEN
        };

        PerformanceTier current = PerformanceTier.EPHEBE;
        for (int i = 0; i < thresholds.length; i++) {
            if (score >= thresholds[i]) {
                current = tiers[i];
            }
        }
        return current;
    }

    private PerformanceTier computeOverallTier(List<ExercisePerformanceDto> exercises) {
        List<Integer> levels = exercises.stream()
                .map(ExercisePerformanceDto::getTierLevel)
                .sorted(Comparator.reverseOrder())
                .limit(3)
                .collect(Collectors.toList());

        if (levels.isEmpty()) return PerformanceTier.EPHEBE;

        double avg = levels.stream().mapToInt(Integer::intValue).average().orElse(1.0);
        int avgLevel = (int) Math.floor(avg);

        return Arrays.stream(PerformanceTier.values())
                .filter(t -> t.getLevel() == avgLevel)
                .findFirst()
                .orElse(PerformanceTier.EPHEBE);
    }

    private Utilisateur findUser(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }

    private ExerciseType parseExerciseType(String name) {
        try {
            return ExerciseType.valueOf(name.toUpperCase());
        } catch (IllegalArgumentException e) {
            throw badRequest("Type d'exercice inconnu : " + name);
        }
    }

    private double round2(double value) {
        return Math.round(value * 100.0) / 100.0;
    }
}
