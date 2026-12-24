package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.persistence.RepasPrevuRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;

@Component
@RequiredArgsConstructor
@Slf4j
public class RepasDeLaVeille {

    private final RepasPrevuRepository repasPrevus;
    private final JournalAlimentaireService journal;
    private final Clock clock;

    // WHY: tant que la journée court, rien ne dit que l'athlète ne notera pas son dîner. À quatre heures,
    // la veille est finie, y compris pour qui l'a notée après minuit.
    @Scheduled(cron = "0 0 4 * * *", zone = "Europe/Paris")
    public void noterCeQuiEtaitPrevu() {
        LocalDate hier = LocalDate.now(clock).minusDays(1);
        long notes = repasPrevus.athletesSansRienDeNote(hier.getDayOfWeek(), hier).stream()
                .filter(username -> noter(username, hier)).count();
        if (notes > 0) log.info("REPAS_DE_LA_VEILLE jour={} athletes={}", hier, notes);
    }

    private boolean noter(String username, LocalDate jour) {
        try {
            return journal.noterCeQuiEtaitPrevu(username, jour);
        } catch (RuntimeException e) {
            log.warn("REPAS_DE_LA_VEILLE_ECHEC user={} jour={} : {}", username, jour, e.getMessage());
            return false;
        }
    }
}
