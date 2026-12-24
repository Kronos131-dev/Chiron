package com.kronos.chiron.core.ia.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.tooManyRequests;

import com.kronos.chiron.core.ia.model.AppelIa;
import com.kronos.chiron.core.ia.persistence.AppelIaRepository;
import com.kronos.chiron.core.ia.persistence.ConsommationIa;
import com.kronos.chiron.core.ia.service.MesureIa;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Service
@Slf4j
public class MesureIaImpl implements MesureIa {

    private static final int CONSERVATION_JOURS = 90;

    private final AppelIaRepository appels;
    private final Clock clock;
    private final int appelsParJour;
    private final BigDecimal coutParJour;

    public MesureIaImpl(AppelIaRepository appels, Clock clock,
            @Value("${chiron.ia.quota.appels-par-jour:300}") int appelsParJour,
            @Value("${chiron.ia.quota.cout-par-jour-usd:0.30}") BigDecimal coutParJour) {
        this.appels = appels;
        this.clock = clock;
        this.appelsParJour = appelsParJour;
        this.coutParJour = coutParJour;
    }

    @Override
    public void verifierQuota(Long utilisateurId) {
        if (utilisateurId == null) return;
        ConsommationIa jour = appels.consommation(utilisateurId, LocalDate.now(clock).atStartOfDay());
        if (jour.appels() >= appelsParJour || jour.coutUsd().compareTo(coutParJour) >= 0) {
            log.warn("IA_QUOTA_ATTEINT utilisateur={} appels={} cout={}", utilisateurId, jour.appels(),
                    jour.coutUsd());
            throw tooManyRequests("Tu as atteint la limite du jour. Chiron revient demain ; ton assistant connecté, "
                    + "lui, reste disponible.");
        }
    }

    // WHY: une mesure perdue ne vaut pas une réponse perdue. Le compte peut aussi avoir été supprimé
    // pendant que le modèle répondait.
    @Override
    public void noter(AppelIa appel) {
        appel.setCreeLe(LocalDateTime.now(clock));
        try {
            appels.save(appel);
        } catch (DataAccessException e) {
            log.warn("IA_MESURE_PERDUE usage={} : {}", appel.getUsage(), e.getClass().getSimpleName());
        }
    }

    @Transactional
    @Scheduled(cron = "0 40 3 * * *")
    @Override
    public void purger() {
        int retires = appels.purger(LocalDateTime.now(clock).minusDays(CONSERVATION_JOURS));
        if (retires > 0) log.info("IA_MESURES_PURGEES {}", retires);
    }
}
