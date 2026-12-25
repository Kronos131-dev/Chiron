package com.kronos.chiron.sante.service.impl;

import com.kronos.chiron.core.TransactionsTemoin;
import com.kronos.chiron.fitbit.client.FitbitClient;
import com.kronos.chiron.fitbit.client.GoogleHealthDataType;
import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.SanteFrequenceCardiaque;
import com.kronos.chiron.sante.model.SourceActivite;
import com.kronos.chiron.sante.model.StatutEnrichissement;
import com.kronos.chiron.sante.persistence.SanteActiviteRepository;
import com.kronos.chiron.sante.persistence.SanteFrequenceCardiaqueRepository;
import com.kronos.chiron.sante.service.ActiviteFusionService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import tools.jackson.databind.json.JsonMapper;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.ZoneId;
import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class MesureMontreServiceImplTest {

    private static final LocalDate JOUR = LocalDate.of(2026, 8, 17);
    private static final LocalDateTime DEBUT = JOUR.atTime(18, 0);
    private static final LocalDateTime FIN = JOUR.atTime(19, 0);

    @Mock
    private FitbitClient fitbitClient;
    @Mock
    private SanteActiviteRepository santeActiviteRepository;
    @Mock
    private SanteFrequenceCardiaqueRepository santeFrequenceCardiaqueRepository;
    @Mock
    private ActiviteFusionService activiteFusionService;
    @Spy
    private TransactionsTemoin transactions = new TransactionsTemoin();
    @Spy
    private Clock clock = Clock.fixed(Instant.parse("2026-08-17T20:00:00Z"), ZoneId.of("Europe/Paris"));
    @InjectMocks
    private MesureMontreServiceImpl service;

    private final Utilisateur user = Utilisateur.builder().id(1L).username("athlete").build();
    private SanteActivite seance;

    @BeforeEach
    void setUp() {
        seance = SanteActivite.builder().id(7L).utilisateur(user).source(SourceActivite.CHIRON_MUSCU)
                .startTime(DEBUT).endTime(FIN).calories(208).caloriesEstimees(true)
                .statutEnrichissement(StatutEnrichissement.ABANDONNE).build();
        when(santeActiviteRepository.findByUtilisateurAndSourceAndStartTimeBetweenOrderByStartTimeAsc(any(), any(),
                any(), any())).thenReturn(List.of(seance));
        when(santeActiviteRepository.findById(7L)).thenReturn(Optional.of(seance));
        googleRepond("{\"rollupDataPoints\":[{\"totalCalories\":{\"kcalSum\":412.6}}]}");
    }

    @Test
    void mesurerSeances_watchCoversTheWholeSession_replacesTheEstimate() {
        poulsPendant(12);

        service.mesurerSeances(user, "token", JOUR, JOUR);

        assertThat(seance.getCalories()).isEqualTo(413);
        assertThat(seance.isCaloriesEstimees()).isFalse();
        verify(fitbitClient).rollUp("token", GoogleHealthDataType.TOTAL_CALORIES,
                Instant.parse("2026-08-17T16:00:00Z"), Instant.parse("2026-08-17T17:00:00Z"), 3600);
    }

    @Test
    void mesurerSeances_googleRepond_aucuneTransactionNEstOuverte() {
        // Given
        AtomicBoolean ouvertePendantLAppel = new AtomicBoolean(true);
        poulsPendant(12);
        when(fitbitClient.rollUp(any(), any(), any(), any(), anyInt())).thenAnswer(appel -> {
            ouvertePendantLAppel.set(transactions.ouverte());
            return new JsonMapper().readTree("{}");
        });

        // When
        service.mesurerSeances(user, "token", JOUR, JOUR);

        // Then
        verify(fitbitClient).rollUp(any(), any(), any(), any(), anyInt());
        assertThat(ouvertePendantLAppel).isFalse();
    }

    @Test
    void mesurerSeances_watchHasNotSentTheEndYet_keepsThePreviousValue() {
        poulsPendant(8);

        service.mesurerSeances(user, "token", JOUR, JOUR);

        assertThat(seance.getCalories()).isEqualTo(208);
        verifyNoInteractions(fitbitClient);
    }

    @Test
    void mesurerSeances_googleFails_keepsThePreviousValue() {
        poulsPendant(12);
        when(fitbitClient.rollUp(any(), any(), any(), any(), anyInt())).thenThrow(new IllegalStateException("429"));

        service.mesurerSeances(user, "token", JOUR, JOUR);

        assertThat(seance.getCalories()).isEqualTo(208);
        verify(santeActiviteRepository, never()).save(any());
    }

    @Test
    void mesurerSeances_sessionAlreadyMeasuredByGoogle_doesNotRecomputeTheHeartRate() {
        poulsPendant(12);
        seance.setPousseGoogle(true);
        seance.setFcMoyenne(131.0);
        seance.setStatutEnrichissement(StatutEnrichissement.COMPLET);

        service.mesurerSeances(user, "token", JOUR, JOUR);

        verifyNoInteractions(activiteFusionService);
        assertThat(seance.getCalories()).isEqualTo(413);
    }

    private void googleRepond(String json) {
        when(fitbitClient.rollUp(any(), any(), any(), any(), anyInt())).thenReturn(new JsonMapper().readTree(json));
    }

    private void poulsPendant(int tranches) {
        when(santeFrequenceCardiaqueRepository.findByUtilisateurAndHorodatageBetweenOrderByHorodatageAsc(any(), any(),
                any())).thenReturn(IntStream.range(0, tranches)
                        .mapToObj(i -> SanteFrequenceCardiaque.builder()
                                .horodatage(DEBUT.plusMinutes(5L * i)).fcMoyenne(120.0).build())
                        .toList());
    }
}
