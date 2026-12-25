package com.kronos.chiron.surveillance.service;

import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.push.service.PushSubscriptionService;
import com.kronos.chiron.push.service.WebPushService;
import com.kronos.chiron.surveillance.model.AnomalieDeLaBase;
import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.concurrent.TimeUnit;

@Service
@RequiredArgsConstructor
@Slf4j
public class VeilleDeLaBase {

    private static final Duration SILENCE_APRES_ALERTE = Duration.ofHours(6);

    private final HikariDataSource base;
    private final PushSubscriptionService abonnements;
    private final WebPushService push;
    private final Clock clock;

    private final Map<AnomalieDeLaBase, Instant> presentesDepuis = new EnumMap<>(AnomalieDeLaBase.class);
    private final Map<AnomalieDeLaBase, Instant> signaleesLe = new EnumMap<>(AnomalieDeLaBase.class);

    // WHY: base bloquée, la liste des appareils à prévenir ne se lit plus. Elle est donc lue d'avance.
    private volatile List<PushSubscription> appareilsAPrevenir = List.of();

    @Scheduled(fixedDelay = 1, timeUnit = TimeUnit.HOURS)
    public void relireLesAppareils() {
        appareilsAPrevenir = abonnements.desAdministrateurs();
    }

    @Scheduled(fixedDelay = 5, timeUnit = TimeUnit.SECONDS)
    public void veiller() {
        HikariPoolMXBean reserve = base.getHikariPoolMXBean();
        if (reserve == null) return;
        int prises = reserve.getActiveConnections();
        int enAttente = reserve.getThreadsAwaitingConnection();
        if (dure(AnomalieDeLaBase.SATURATION, enAttente > 0)) signaler(AnomalieDeLaBase.SATURATION, prises, enAttente);
        if (dure(AnomalieDeLaBase.FUITE, prises > 0)) signaler(AnomalieDeLaBase.FUITE, prises, enAttente);
    }

    private boolean dure(AnomalieDeLaBase anomalie, boolean presente) {
        if (!presente) {
            presentesDepuis.remove(anomalie);
            return false;
        }
        Instant maintenant = clock.instant();
        Instant debut = presentesDepuis.computeIfAbsent(anomalie, nouvelle -> maintenant);
        return !debut.plus(anomalie.getTolerance()).isAfter(maintenant);
    }

    private void signaler(AnomalieDeLaBase anomalie, int prises, int enAttente) {
        Instant maintenant = clock.instant();
        Instant derniereAlerte = signaleesLe.get(anomalie);
        if (derniereAlerte != null && derniereAlerte.plus(SILENCE_APRES_ALERTE).isAfter(maintenant)) return;
        log.warn("BASE_{} prises={} sur={} enAttente={}", anomalie, prises, base.getMaximumPoolSize(), enAttente);
        signaleesLe.put(anomalie, maintenant);
        appareilsAPrevenir.forEach(appareil -> prevenir(appareil, anomalie));
    }

    private void prevenir(PushSubscription appareil, AnomalieDeLaBase anomalie) {
        try {
            push.envoyer(List.of(appareil), anomalie.titre(appareil.getLangue()), anomalie.corps(appareil.getLangue()),
                    "/");
        } catch (RuntimeException e) {
            log.warn("BASE_ALERTE_ECHEC anomalie={} appareil={} : {}", anomalie, appareil.getId(), e.getMessage());
        }
    }
}
