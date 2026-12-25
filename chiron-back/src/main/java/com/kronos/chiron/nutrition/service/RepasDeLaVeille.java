package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.persistence.RepasPrevuRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.context.event.ApplicationReadyEvent;
import org.springframework.context.event.EventListener;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Component
@RequiredArgsConstructor
@Slf4j
public class RepasDeLaVeille {

    private static final int HEURE_DE_FIN_DE_JOURNEE = 4;

    private final RepasPrevuRepository repasPrevus;
    private final JournalAlimentaireService journal;
    private final Clock clock;

    // WHY: tant que la journée court, rien ne dit que l'athlète ne notera pas son dîner. À quatre heures,
    // la veille est finie, y compris pour qui l'a notée après minuit. Le passage au démarrage rattrape les
    // nuits où le serveur était arrêté à cette heure-là.
    @EventListener(ApplicationReadyEvent.class)
    @Scheduled(cron = "0 0 " + HEURE_DE_FIN_DE_JOURNEE + " * * *", zone = "Europe/Paris")
    public void noterCeQuiEtaitPrevu() {
        LocalDate dernierJourFini = LocalDateTime.now(clock).minusHours(HEURE_DE_FIN_DE_JOURNEE).toLocalDate()
                .minusDays(1);
        long journees = repasPrevus.athletesAReprendre(dernierJourFini).stream()
                .mapToLong(username -> reprendre(username, dernierJourFini)).sum();
        if (journees > 0) log.info("REPAS_DE_LA_VEILLE jour={} journees={}", dernierJourFini, journees);
    }

    private long reprendre(String username, LocalDate jusquAu) {
        try {
            return journal.reprendreLePlanning(username, jusquAu);
        } catch (RuntimeException e) {
            log.warn("REPAS_DE_LA_VEILLE_ECHEC user={} jour={} : {}", username, jusquAu, e.getMessage());
            return 0;
        }
    }
}
