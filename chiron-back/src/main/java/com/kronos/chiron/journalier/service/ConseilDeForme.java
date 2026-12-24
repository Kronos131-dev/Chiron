package com.kronos.chiron.journalier.service;

import com.kronos.chiron.journalier.dto.EtatDuJourDto;

import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.OptionalDouble;
import java.util.function.Function;

public final class ConseilDeForme {

    private static final double NUIT_TROP_COURTE = 5;
    private static final double NUITS_COURTES = 6;

    private ConseilDeForme() {
    }

    // WHY: les états arrivent du plus ancien au plus récent.
    public static Optional<String> pour(List<EtatDuJourDto> etats) {
        if (etats.isEmpty()) return Optional.empty();
        EtatDuJourDto dernier = etats.getLast();
        if (auMoins(dernier.fatigue(), 5)) return conseil("repos ou mobilité", "fatigue à 5/5");
        if (dernier.sommeilHeures() != null && dernier.sommeilHeures() < NUIT_TROP_COURTE) {
            return conseil("séance légère, 50 à 60 % de l'intensité habituelle",
                    "nuit de " + dixieme(dernier.sommeilHeures()) + " h");
        }
        if (auMoins(dernier.courbatures(), 4)) {
            return conseil("séance légère sur d'autres muscles", "courbatures à " + dernier.courbatures() + "/5");
        }
        OptionalDouble fatigue = moyenne(etats, e -> enDecimal(e.fatigue()));
        OptionalDouble sommeil = moyenne(etats, EtatDuJourDto::sommeilHeures);
        OptionalDouble energie = moyenne(etats, e -> enDecimal(e.energie()));
        if (fatigue.orElse(0) >= 3.5) {
            return conseil("séance modérée, 70 à 80 % de l'intensité",
                    "fatigue moyenne de " + dixieme(fatigue.getAsDouble()) + "/5");
        }
        if (sommeil.isPresent() && sommeil.getAsDouble() < NUITS_COURTES) {
            return conseil("séance modérée", dixieme(sommeil.getAsDouble()) + " h de sommeil en moyenne");
        }
        if (energie.orElse(0) >= 4) {
            return conseil("séance lourde possible", "énergie moyenne de " + dixieme(energie.getAsDouble()) + "/5");
        }
        return conseil("séance normale", "aucun signal d'alerte");
    }

    private static Optional<String> conseil(String seance, String raison) {
        return Optional.of(seance + " (" + raison + ")");
    }

    private static boolean auMoins(Integer note, int seuil) {
        return note != null && note >= seuil;
    }

    private static Double enDecimal(Integer note) {
        return note == null ? null : note.doubleValue();
    }

    private static OptionalDouble moyenne(List<EtatDuJourDto> etats, Function<EtatDuJourDto, Double> mesure) {
        return etats.stream().map(mesure).filter(Objects::nonNull).mapToDouble(Double::doubleValue).average();
    }

    private static String dixieme(double valeur) {
        return String.format(Locale.FRANCE, "%.1f", valeur);
    }
}
