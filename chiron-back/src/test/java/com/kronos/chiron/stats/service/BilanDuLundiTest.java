package com.kronos.chiron.stats.service;

import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.push.service.PushSubscriptionService;
import com.kronos.chiron.push.service.WebPushService;
import com.kronos.chiron.stats.dto.BilanHebdoDto;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Entrainement;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Forme;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Nutrition;
import com.kronos.chiron.stats.dto.BilanHebdoDto.Record;
import com.kronos.chiron.stats.dto.ComparaisonHebdoDto;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.verifyNoMoreInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class BilanDuLundiTest {

    private static final LocalDate LUNDI = LocalDate.of(2026, 12, 14);

    @Mock
    private PushSubscriptionService abonnements;
    @Mock
    private BilanHebdoService bilans;
    @Mock
    private WebPushService push;

    @InjectMocks
    private BilanDuLundi bilanDuLundi;

    private final Utilisateur athlete = Utilisateur.builder().id(7L).build();
    private final Utilisateur autre = Utilisateur.builder().id(8L).build();

    @Test
    void prevenir_eachDevice_readsItsOwnLanguage() {
        PushSubscription telephone = appareil(athlete, "fr");
        PushSubscription ordinateur = appareil(athlete, "en");
        when(abonnements.pourLeBilanHebdo()).thenReturn(List.of(telephone, ordinateur));
        semaine(athlete, 3, 5, new Record("Squat", 8, 110), new Record("Tractions", 9, 0), new Record("Dips", 12, 10));

        bilanDuLundi.prevenir();

        verify(push).envoyer(List.of(telephone), "Ton bilan de la semaine",
                "3 séances. 3 records : Squat, Tractions…. 5 jours de repas notés.", "/bilan?semaine=2026-12-14");
        verify(push).envoyer(List.of(ordinateur), "Your week in review",
                "3 sessions. 3 records: Squat, Tractions…. 5 days of meals logged.", "/bilan?semaine=2026-12-14");
    }

    @Test
    void prevenir_emptyWeek_staysSilent() {
        when(abonnements.pourLeBilanHebdo()).thenReturn(List.of(appareil(athlete, "fr")));
        semaine(athlete, 0, 0);

        bilanDuLundi.prevenir();

        verifyNoInteractions(push);
    }

    @Test
    void prevenir_oneAccountFailing_doesNotStopTheOthers() {
        PushSubscription sien = appareil(autre, "fr");
        when(abonnements.pourLeBilanHebdo()).thenReturn(List.of(appareil(athlete, "fr"), sien));
        when(bilans.comparer(athlete, null)).thenThrow(new IllegalStateException("base"));
        semaine(autre, 1, 0);

        bilanDuLundi.prevenir();

        verify(push).envoyer(List.of(sien), "Ton bilan de la semaine", "1 séance.", "/bilan?semaine=2026-12-14");
        verifyNoMoreInteractions(push);
    }

    private void semaine(Utilisateur a, int seances, int joursNotes, Record... records) {
        BilanHebdoDto semaine = new BilanHebdoDto(LUNDI, LUNDI.plusDays(6),
                new Entrainement(seances, 0, 0, 0, 0, Map.of(), List.of(records)),
                new Nutrition(joursNotes, null, null, null, null),
                new Forme(null, null, null, null, null, null, null, null), null);
        when(bilans.comparer(a, null)).thenReturn(new ComparaisonHebdoDto(semaine, semaine));
    }

    private static PushSubscription appareil(Utilisateur a, String langue) {
        return PushSubscription.builder().utilisateur(a).langue(langue).bilanHebdo(true).build();
    }
}
