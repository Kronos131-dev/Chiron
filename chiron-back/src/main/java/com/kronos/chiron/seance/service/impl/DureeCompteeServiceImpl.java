package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.DureeFaite;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.seance.service.DureeSeance;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Duration;
import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Optional;

import static java.util.stream.Collectors.averagingDouble;
import static java.util.stream.Collectors.groupingBy;

@Service
@RequiredArgsConstructor
public class DureeCompteeServiceImpl implements DureeCompteeService {

    private final SeanceRepository seances;

    // WHY: une séance oubliée ouverte a bien eu lieu. La compter pour zéro fausserait un total d'heures
    // autant que la compter pour une nuit : elle vaut la durée habituelle de l'athlète, calculée à part
    // pour le cardio, dont une longue sortie tirerait la musculation vers le haut.
    @Transactional(readOnly = true)
    @Override
    public Map<Long, DureeSeanceDto> parSeance(String username, Collection<Seance> faites) {
        Map<Boolean, Double> habituelles = faites.stream().anyMatch(DureeSeance::estOubliee)
                ? minutesHabituelles(username)
                : Map.of();
        Map<Long, DureeSeanceDto> durees = new HashMap<>();
        faites.forEach(seance -> duree(seance, habituelles).ifPresent(duree -> durees.put(seance.getId(), duree)));
        return durees;
    }

    private static Optional<DureeSeanceDto> duree(Seance seance, Map<Boolean, Double> habituelles) {
        if (!DureeSeance.estOubliee(seance)) {
            return DureeSeance.de(seance).map(reelle -> new DureeSeanceDto(arrondi(minutes(reelle)), false));
        }
        return Optional.ofNullable(habituelles.get(DureeSeance.estDuCardio(seance)))
                .map(habituelle -> new DureeSeanceDto(arrondi(habituelle), true));
    }

    private Map<Boolean, Double> minutesHabituelles(String username) {
        return seances.findDurees(username).stream().filter(faite -> duree(faite).isPresent())
                .collect(groupingBy(faite -> estDuCardio(faite),
                        averagingDouble(faite -> minutes(duree(faite).orElseThrow()))));
    }

    private static Optional<Duration> duree(DureeFaite faite) {
        return DureeSeance.entre(faite.getDebut(), faite.getFin(), () -> estDuCardio(faite));
    }

    private static boolean estDuCardio(DureeFaite faite) {
        return faite.getExercicesDeMusculation() == 0;
    }

    private static double minutes(Duration duree) {
        return duree.toSeconds() / 60.0;
    }

    private static int arrondi(double minutes) {
        return (int) Math.round(minutes);
    }
}
