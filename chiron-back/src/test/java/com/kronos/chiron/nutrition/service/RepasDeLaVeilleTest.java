package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.persistence.RepasPrevuRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.time.DayOfWeek;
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
    @Spy
    private Clock clock = Clock.fixed(Instant.parse("2026-12-23T03:00:00Z"), ZoneId.of("Europe/Paris"));
    @InjectMocks
    private RepasDeLaVeille repasDeLaVeille;

    @Test
    void noterCeQuiEtaitPrevu_oneAccountFailing_doesNotStopTheOthers() {
        when(repasPrevus.athletesSansRienDeNote(DayOfWeek.TUESDAY, MARDI)).thenReturn(List.of("danae", "persee"));
        when(journal.noterCeQuiEtaitPrevu("danae", MARDI)).thenThrow(new IllegalStateException("base"));

        repasDeLaVeille.noterCeQuiEtaitPrevu();

        verify(journal).noterCeQuiEtaitPrevu("persee", MARDI);
    }
}
