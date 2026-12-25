package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.persistence.RepasPrevuRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RepasDeLaVeilleTest {

    private static final LocalDate MARDI = LocalDate.of(2026, 12, 22);

    @Mock
    private RepasPrevuRepository repasPrevus;
    @Mock
    private JournalAlimentaireService journal;

    @ParameterizedTest
    @CsvSource({"2026-12-23T03:00:00Z, 2026-12-22", "2026-12-23T13:30:00Z, 2026-12-22",
            "2026-12-23T01:30:00Z, 2026-12-21"})
    void noterCeQuiEtaitPrevu_atFourOrAtStartup_stopsAtTheLastFinishedDay(Instant maintenant, LocalDate dernierJour) {
        when(repasPrevus.athletesAReprendre(dernierJour)).thenReturn(List.of("danae"));

        repasDeLaVeille(maintenant).noterCeQuiEtaitPrevu();

        verify(journal).reprendreLePlanning("danae", dernierJour);
    }

    @Test
    void noterCeQuiEtaitPrevu_oneAccountFailing_doesNotStopTheOthers() {
        when(repasPrevus.athletesAReprendre(MARDI)).thenReturn(List.of("danae", "persee"));
        when(journal.reprendreLePlanning("danae", MARDI)).thenThrow(new IllegalStateException("base"));

        repasDeLaVeille(Instant.parse("2026-12-23T03:00:00Z")).noterCeQuiEtaitPrevu();

        verify(journal).reprendreLePlanning("persee", MARDI);
    }

    private RepasDeLaVeille repasDeLaVeille(Instant maintenant) {
        return new RepasDeLaVeille(repasPrevus, journal, Clock.fixed(maintenant, ZoneId.of("Europe/Paris")));
    }
}
