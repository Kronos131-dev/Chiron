package com.kronos.chiron.sante.service;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.function.Consumer;

@Service
@RequiredArgsConstructor
@Slf4j
public class SanteSyncScheduler {

    private static final int JOURS_RATTRAPAGE = 3;
    private static final int JOURS_DU_RELEVE = 2;
    private static final int JOURS_FUSION = 7;

    private final SanteSyncService santeSyncService;
    private final ActiviteFusionService activiteFusionService;
    private final UtilisateurRepository utilisateurRepository;

    @Scheduled(cron = "0 30 5 * * *")
    public void syncQuotidien() {
        pourChaqueCompteLie("QUOTIDIEN", username -> santeSyncService.syncRecent(username, JOURS_RATTRAPAGE));
    }

    // WHY: Google n'accepte aucun filtre de date sur les exercices et rend tout l'historique, page
    // par page. Ils ne partent donc qu'une fois par heure, le reste tous les quarts d'heure.
    @Scheduled(cron = "0 0 6-23 * * *")
    public void syncHoraire() {
        pourChaqueCompteLie("HORAIRE", username -> santeSyncService.syncRecent(username, JOURS_DU_RELEVE));
    }

    @Scheduled(cron = "0 15,30,45 6-23 * * *")
    public void releverMontres() {
        pourChaqueCompteLie("MONTRE", santeSyncService::releverMontre);
    }

    private void pourChaqueCompteLie(String passage, Consumer<String> synchronisation) {
        List<Utilisateur> lies = utilisateurRepository.findByFitbitRefreshTokenEncryptedIsNotNull();
        for (Utilisateur user : lies) {
            try {
                synchronisation.accept(user.getUsername());
                activiteFusionService.fusionnerFenetre(user, JOURS_FUSION);
            } catch (RuntimeException e) {
                log.warn("SANTE_SYNC_COMPTE_ECHEC passage={} user={} : {}", passage, user.getUsername(),
                        e.getMessage());
            }
        }
        if (!lies.isEmpty()) {
            log.info("SANTE_SYNC_PASSAGE passage={} utilisateurs={}", passage, lies.size());
        }
    }
}
