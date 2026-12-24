package com.kronos.chiron.stats.service.impl;

import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.service.EffortMusculaire;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.DureeSeance;
import com.kronos.chiron.stats.dto.MuscleRecuperationDto;
import com.kronos.chiron.stats.service.RecuperationService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class RecuperationServiceImpl implements RecuperationService {

    private static final double SERIES_POUR_UNE_CHARGE_PLEINE = 10;
    private static final double CHALEUR_D_UN_MUSCLE_PRET = 0.2;
    private static final int HEURES_GRANDS_MUSCLES = 72;
    private static final int HEURES_PETITS_MUSCLES = 48;
    private static final Set<MuscleGroup> GRANDS_MUSCLES = Set.of(MuscleGroup.QUADRICEPS, MuscleGroup.ISCHIO_JAMBIERS,
            MuscleGroup.FESSIERS, MuscleGroup.DOS, MuscleGroup.PECTORAUX, MuscleGroup.LOMBAIRES);

    private final SeanceRepository seanceRepository;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public List<MuscleRecuperationDto> getRecuperation(String username) {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        Map<MuscleGroup, List<Effort>> efforts = new EnumMap<>(MuscleGroup.class);
        for (Seance seance : seanceRepository.findFaitesDepuis(username,
                maintenant.minusHours(HEURES_GRANDS_MUSCLES))) {
            LocalDateTime fin = seance.getStartTime().plus(DureeSeance.de(seance).orElse(Duration.ZERO));
            EffortMusculaire.seriesParMuscle(seance.getExercices()).forEach((muscle, series) -> efforts
                    .computeIfAbsent(muscle, absent -> new ArrayList<>())
                    .add(new Effort(fin, series, heuresDepuis(fin, maintenant))));
        }
        return efforts.entrySet().stream()
                .filter(entree -> entree.getKey() != MuscleGroup.CARDIO)
                .map(entree -> recuperation(entree.getKey(), entree.getValue()))
                .filter(muscle -> muscle.chaleur() > 0)
                .sorted(Comparator.comparingDouble(MuscleRecuperationDto::chaleur).reversed())
                .toList();
    }

    private MuscleRecuperationDto recuperation(MuscleGroup muscle, List<Effort> efforts) {
        int heuresDeRepos = GRANDS_MUSCLES.contains(muscle) ? HEURES_GRANDS_MUSCLES : HEURES_PETITS_MUSCLES;
        return new MuscleRecuperationDto(
                muscle.name(),
                Math.round(chaleurDans(0, efforts, heuresDeRepos) * 100) / 100.0,
                efforts.stream().mapToDouble(Effort::series).sum(),
                efforts.stream().map(Effort::fin).max(Comparator.naturalOrder()).orElseThrow(),
                heuresAvantDEtrePret(efforts, heuresDeRepos));
    }

    private static double chaleurDans(int heures, List<Effort> efforts, int heuresDeRepos) {
        return 1 - efforts.stream()
                .mapToDouble(effort -> 1 - effort.chaleur(heures, heuresDeRepos))
                .reduce(1, (a, b) -> a * b);
    }

    private static int heuresAvantDEtrePret(List<Effort> efforts, int heuresDeRepos) {
        return IntStream.range(0, heuresDeRepos)
                .filter(heures -> chaleurDans(heures, efforts, heuresDeRepos) <= CHALEUR_D_UN_MUSCLE_PRET)
                .findFirst()
                .orElse(heuresDeRepos);
    }

    private static double heuresDepuis(LocalDateTime fin, LocalDateTime maintenant) {
        return Math.max(0, Duration.between(fin, maintenant).toMinutes() / 60.0);
    }

    private record Effort(LocalDateTime fin, double series, double heuresEcoulees) {

        double charge() {
            return Math.min(1, series / SERIES_POUR_UNE_CHARGE_PLEINE);
        }

        double chaleur(int dansHeures, int heuresDeRepos) {
            return charge() * Math.max(0, 1 - (heuresEcoulees + dansHeures) / heuresDeRepos);
        }
    }
}
