package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.fitbit.service.FitbitPushService;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.sante.service.ActiviteEnrichissementService;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.ClotureSeanceService;
import com.kronos.chiron.seance.service.DureeSeance;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;

@Service
@RequiredArgsConstructor
public class ClotureSeanceServiceImpl implements ClotureSeanceService {

    private static final Duration DERNIER_EXERCICE = Duration.ofMinutes(15);

    private final SeanceRepository seances;
    private final ActiviteEnrichissementService enrichissement;
    private final FitbitPushService montre;
    private final SalleService salles;
    private final Clock clock;

    // WHY: une séance s'écrit avant le moindre exercice. Abandonnée en route, elle laisserait une
    // coquille vide que le profil compterait parmi ses dernières batailles : elle s'efface.
    @Transactional
    @Override
    public void cloturer(Seance seance) {
        if (seance.getExercices().isEmpty()) {
            seances.delete(seance);
            return;
        }
        LocalDateTime maintenant = LocalDateTime.now(clock);
        seance.setEndTime(maintenant);
        Exercice dernier = seance.getExercices().getLast();
        if (dernier.getEndTime() == null) dernier.setEndTime(maintenant);
        seances.save(seance);
        salles.completerAvec(seance);
        enrichissement.planifierEnrichissement(seance);
        if (DureeSeance.de(seance).isPresent()) pousserApresCommit(seance.getId());
    }

    // WHY: une séance oubliée ouverte ne dure pas jusqu'à la suivante. Elle s'arrête peu après son
    // dernier exercice, et n'est pas envoyée à la montre, qui en ferait un effort de plusieurs jours.
    @Transactional
    @Override
    public void abandonner(Seance seance) {
        if (seance.getExercices().isEmpty()) {
            seances.delete(seance);
            return;
        }
        LocalDateTime dernierEffort = seance.getExercices().getLast().getStartTime();
        LocalDateTime fin = (dernierEffort == null ? seance.getStartTime() : dernierEffort).plus(DERNIER_EXERCICE);
        LocalDateTime maintenant = LocalDateTime.now(clock);
        seance.setEndTime(fin.isAfter(maintenant) ? maintenant : fin);
        seances.save(seance);
        salles.completerAvec(seance);
    }

    // WHY: le push est @Async. Lancé avant le commit, son fil d'exécution ne verrait ni la fin de la
    // séance ni la ligne d'enrichissement qu'il doit compléter.
    private void pousserApresCommit(Long seanceId) {
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                montre.pousserSeance(seanceId);
            }
        });
    }
}
