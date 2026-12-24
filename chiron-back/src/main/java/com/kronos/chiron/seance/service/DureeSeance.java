package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.function.BooleanSupplier;

public final class DureeSeance {

    public static final Duration MUSCULATION_MAX = Duration.ofHours(4);
    public static final Duration CARDIO_MAX = Duration.ofHours(24);

    private DureeSeance() {
    }

    public static Optional<Duration> de(Seance seance) {
        return entre(seance.getStartTime(), seance.getEndTime(), () -> estDuCardio(seance));
    }

    public static boolean estOubliee(Seance seance) {
        return seance.getStartTime() != null && seance.getEndTime() != null
                && seance.getEndTime().isAfter(seance.getStartTime()) && de(seance).isEmpty();
    }

    // WHY: une séance qui dépasse ces bornes a été oubliée ouverte. Son heure de fin est celle où l'athlète
    // a rouvert l'application, elle ne dit rien de l'effort : la durée est inconnue, pas plafonnée.
    // Savoir si la séance est du cardio lit ses exercices en base, donc seule une séance longue le demande.
    public static Optional<Duration> entre(LocalDateTime debut, LocalDateTime fin, BooleanSupplier cardio) {
        if (debut == null || fin == null) return Optional.empty();
        Duration duree = Duration.between(debut, fin);
        if (!duree.isPositive() || duree.compareTo(CARDIO_MAX) > 0) return Optional.empty();
        return duree.compareTo(MUSCULATION_MAX) <= 0 || cardio.getAsBoolean() ? Optional.of(duree) : Optional.empty();
    }

    public static boolean estDuCardio(Seance seance) {
        List<Exercice> exercices = seance.getExercices();
        return !exercices.isEmpty() && exercices.stream()
                .allMatch(e -> e.getDefinition() != null && e.getDefinition().getCardioType() != null);
    }
}
