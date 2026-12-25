package com.kronos.chiron.sante.service.impl;

import com.kronos.chiron.fitbit.service.FitbitService;
import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.SourceActivite;
import com.kronos.chiron.sante.model.StatutEnrichissement;
import com.kronos.chiron.sante.model.TypeActivite;
import com.kronos.chiron.sante.persistence.SanteActiviteRepository;
import com.kronos.chiron.sante.service.ActiviteEnrichissementService;
import com.kronos.chiron.sante.service.ActiviteFusionService;
import com.kronos.chiron.sante.service.CaloriesSeanceService;
import com.kronos.chiron.sante.service.SanteSyncService;
import com.kronos.chiron.seance.model.Seance;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionOperations;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;
import java.util.function.Consumer;

@Service
@RequiredArgsConstructor
@Slf4j
public class ActiviteEnrichissementServiceImpl implements ActiviteEnrichissementService {

    // WHY: le dernier palier n'était jamais atteint — la borne d'abandon se déclenchait à la
    // tentative 5 avant que BACKOFF[4] ne soit lu, ce qui fermait la fenêtre à 2 h 47. Or la
    // fréquence cardiaque n'arrive dans Google que quand le bracelet se synchronise, plusieurs
    // heures après la séance : on abandonnait systématiquement avant la seule donnée attendue.
    private static final Duration[] BACKOFF = {Duration.ofMinutes(2), Duration.ofMinutes(10),
            Duration.ofMinutes(30), Duration.ofHours(2), Duration.ofHours(6)};

    // WHY: la séance est poussée vers Google Health au moment même où elle se termine, et c'est
    // Google qui construit ensuite l'activité autour de l'intervalle qu'on lui a donné — calories,
    // fréquence moyenne, minutes de zone. Interroger dans la seconde ne ramenait donc jamais que
    // l'enveloppe qu'on venait d'écrire. La première tentative attend que le calcul ait eu lieu.
    private static final Duration DELAI_CALCUL_GOOGLE = Duration.ofMinutes(5);

    private final SanteActiviteRepository santeActiviteRepository;
    private final FitbitService fitbitService;
    private final SanteSyncService santeSyncService;
    private final ActiviteFusionService activiteFusionService;
    private final CaloriesSeanceService caloriesSeanceService;
    private final TransactionOperations transactions;
    private final Clock clock;

    @Override
    @Transactional
    public void planifierEnrichissement(Seance seance) {
        SanteActivite activite = SanteActivite.builder()
                .utilisateur(seance.getUtilisateur())
                .seance(seance)
                .source(SourceActivite.CHIRON_MUSCU)
                .typeActivite(TypeActivite.MUSCULATION)
                .startTime(seance.getStartTime())
                .endTime(seance.getEndTime())
                .statutEnrichissement(StatutEnrichissement.EN_ATTENTE)
                .tentativesEnrichissement(0)
                .prochaineTentativeAt(LocalDateTime.now(clock).plus(DELAI_CALCUL_GOOGLE))
                .build();
        santeActiviteRepository.save(activite);
    }

    @Override
    @Transactional
    public void enregistrerPousseeGoogle(Long seanceId, String externalId) {
        if (seanceId == null) return;
        santeActiviteRepository.findBySeanceId(seanceId).ifPresent(activite -> {
            activite.setPousseGoogle(true);
            if (externalId != null && !externalId.isBlank() && activite.getExternalId() == null) {
                activite.setExternalId(externalId);
            }
            santeActiviteRepository.save(activite);
            log.info("SANTE_ACTIVITE_POUSSEE activiteId={} externalId={}", activite.getId(),
                    activite.getExternalId());
        });
    }

    // WHY: aucune transaction n'enveloppe la tentative. Elle interroge Google une vingtaine de fois,
    // et garderait la connexion à la base pendant toutes ces attentes.
    @Override
    public void tenterEnrichissement(Long activiteId) {
        String username = transactions.execute(transaction -> enAttente(activiteId)
                .map(activite -> activite.getUtilisateur().getUsername()).orElse(null));
        if (username == null) return;

        try {
            fitbitService.getValidToken(username);
        } catch (FitbitService.NotLinkedException | FitbitService.ExpiredException e) {
            siEncoreEnAttente(activiteId,
                    activite -> abandonner(activite, "Compte Google Health non lié ou expiré."));
            return;
        }

        try {
            santeSyncService.syncRecent(username, 1);
        } catch (RuntimeException e) {
            log.warn("SANTE_ACTIVITE_SYNC_ECHEC activiteId={} message={}", activiteId, e.getMessage());
        }

        siEncoreEnAttente(activiteId, this::conclureTentative);
    }

    private Optional<SanteActivite> enAttente(Long activiteId) {
        return santeActiviteRepository.findById(activiteId)
                .filter(activite -> activite.getStatutEnrichissement() == StatutEnrichissement.EN_ATTENTE);
    }

    private void siEncoreEnAttente(Long activiteId, Consumer<SanteActivite> suite) {
        transactions.executeWithoutResult(transaction -> enAttente(activiteId).ifPresent(suite));
    }

    private void conclureTentative(SanteActivite activite) {
        activiteFusionService.fusionnerActivite(activite);

        boolean donneesTrouvees = activite.getFcMoyenne() != null && activite.getChargeCardio() != null;
        int tentative = activite.getTentativesEnrichissement() + 1;
        activite.setTentativesEnrichissement(tentative);

        if (donneesTrouvees) {
            activite.setStatutEnrichissement(StatutEnrichissement.COMPLET);
            activite.setProchaineTentativeAt(null);
        } else if (tentative > BACKOFF.length) {
            activite.setStatutEnrichissement(StatutEnrichissement.ABANDONNE);
            activite.setProchaineTentativeAt(null);
        } else {
            activite.setProchaineTentativeAt(LocalDateTime.now(clock).plus(BACKOFF[tentative - 1]));
        }

        santeActiviteRepository.save(activite);
    }

    // WHY: abandonner ne veut pas dire laisser la case vide. Sans compte Google Health lie, la
    // frequence cardiaque n'arrivera jamais, et la seance restait sans calories dans le journal
    // alors que sa duree, les exercices et la morphologie de l'athlete suffisent a en donner
    // l'ordre de grandeur. Le drapeau dit a l'ecran que le chiffre est calcule, pas mesure.
    private void abandonner(SanteActivite activite, String message) {
        if (activite.getCalories() == null) {
            Integer estimees = caloriesSeanceService.estimer(activite);
            if (estimees != null && estimees > 0) {
                activite.setCalories(estimees);
                activite.setCaloriesEstimees(true);
            }
        }
        activite.setStatutEnrichissement(StatutEnrichissement.ABANDONNE);
        activite.setProchaineTentativeAt(null);
        santeActiviteRepository.save(activite);
        log.info("SANTE_ACTIVITE_ABANDON activiteId={} calories={} message={}", activite.getId(),
                activite.getCalories(), message);
    }
}
