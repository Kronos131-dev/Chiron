package com.kronos.chiron.sante.service;

import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.TypeActivite;
import com.kronos.chiron.seance.service.DureeSeance;

import java.time.Duration;
import java.util.Optional;

public final class DureeActivite {

    private DureeActivite() {
    }

    public static Optional<Duration> de(SanteActivite activite) {
        return DureeSeance.entre(activite.getStartTime(), activite.getEndTime(), () -> estDuCardio(activite));
    }

    // WHY: toute séance Chiron est rangée en MUSCULATION, même une sortie à pied. Quand la séance est
    // connue, ce sont donc ses exercices qui tranchent, pas le type.
    private static boolean estDuCardio(SanteActivite activite) {
        return activite.getSeance() != null
                ? DureeSeance.estDuCardio(activite.getSeance())
                : activite.getTypeActivite() != TypeActivite.MUSCULATION;
    }
}
