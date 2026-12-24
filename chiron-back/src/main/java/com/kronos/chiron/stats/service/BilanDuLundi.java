package com.kronos.chiron.stats.service;

import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.push.service.PushSubscriptionService;
import com.kronos.chiron.push.service.WebPushService;
import com.kronos.chiron.stats.dto.BilanHebdoDto;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Map;

import static java.util.stream.Collectors.groupingBy;

@Service
@RequiredArgsConstructor
@Slf4j
public class BilanDuLundi {

    private static final String PAGE = "/bilan?semaine=";

    private final PushSubscriptionService abonnements;
    private final BilanHebdoService bilans;
    private final WebPushService push;

    @Scheduled(cron = "0 0 8 * * MON", zone = "Europe/Paris")
    public void prevenir() {
        Map<Long, List<PushSubscription>> parAthlete = abonnements.pourLeBilanHebdo().stream()
                .collect(groupingBy(abonnement -> abonnement.getUtilisateur().getId()));
        parAthlete.forEach((id, appareils) -> {
            try {
                prevenir(appareils);
            } catch (RuntimeException e) {
                log.warn("BILAN_DU_LUNDI_ECHEC utilisateur={} : {}", id, e.getMessage());
            }
        });
        if (!parAthlete.isEmpty()) log.info("BILAN_DU_LUNDI athletes={}", parAthlete.size());
    }

    private void prevenir(List<PushSubscription> appareils) {
        BilanHebdoDto semaine = bilans.comparer(appareils.getFirst().getUtilisateur(), null).semaine();
        if (semaine.entrainement().seances() == 0 && semaine.nutrition().joursNotes() == 0) return;
        appareils.stream().collect(groupingBy(PushSubscription::getLangue)).forEach((langue, memeLangue) -> {
            AnnonceDuBilan annonce = AnnonceDuBilan.de(semaine, langue);
            push.envoyer(memeLangue, annonce.titre(), annonce.corps(), PAGE + semaine.lundi());
        });
    }
}
