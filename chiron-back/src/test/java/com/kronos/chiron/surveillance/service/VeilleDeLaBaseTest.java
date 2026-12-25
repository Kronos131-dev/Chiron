package com.kronos.chiron.surveillance.service;

import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.push.service.PushSubscriptionService;
import com.kronos.chiron.push.service.WebPushService;
import com.zaxxer.hikari.HikariDataSource;
import com.zaxxer.hikari.HikariPoolMXBean;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class VeilleDeLaBaseTest {

    private static final Duration PASSAGE = Duration.ofSeconds(5);

    @Mock
    private HikariDataSource base;
    @Mock
    private HikariPoolMXBean reserve;
    @Mock
    private PushSubscriptionService abonnements;
    @Mock
    private WebPushService push;
    @Mock
    private Clock clock;

    private final PushSubscription telephone = PushSubscription.builder().id(1L).langue("fr").build();
    private Instant maintenant = Instant.parse("2026-12-25T12:00:00Z");
    private VeilleDeLaBase veille;

    @BeforeEach
    void setUp() {
        veille = new VeilleDeLaBase(base, abonnements, push, clock);
        when(base.getHikariPoolMXBean()).thenReturn(reserve);
        when(clock.instant()).thenAnswer(appel -> maintenant);
        when(abonnements.desAdministrateurs()).thenReturn(List.of(telephone));
        veille.relireLesAppareils();
    }

    @Test
    void veiller_screensWaitingOverTenSeconds_warnsOnce() {
        connexions(10, 4);

        veillerPendant(Duration.ofMinutes(1));

        verify(push, times(1)).envoyer(eq(List.of(telephone)), contains("saturée"), any(), eq("/"));
    }

    @Test
    void veiller_shortRush_staysSilent() {
        connexions(10, 4);
        veillerPendant(Duration.ofSeconds(5));
        connexions(0, 0);
        veillerPendant(PASSAGE);
        connexions(10, 4);

        veillerPendant(Duration.ofSeconds(5));

        verifyNoInteractions(push);
    }

    @Test
    void veiller_oneConnectionNeverReturned_warnsBeforeTheOutage() {
        connexions(1, 0);

        veillerPendant(Duration.ofMinutes(9));
        verifyNoInteractions(push);
        veillerPendant(Duration.ofMinutes(2));

        verify(push, times(1)).envoyer(eq(List.of(telephone)), contains("ne revient pas"), any(), eq("/"));
    }

    @Test
    void veiller_leakStillThereTheNextDay_warnsAgain() {
        connexions(1, 0);
        veillerPendant(Duration.ofMinutes(11));

        maintenant = maintenant.plus(Duration.ofHours(7));
        veille.veiller();

        verify(push, times(2)).envoyer(any(), contains("ne revient pas"), any(), any());
    }

    @Test
    void veiller_blockedDatabase_warnsWithoutReadingIt() {
        when(abonnements.desAdministrateurs()).thenThrow(new IllegalStateException("aucune connexion libre"));
        connexions(10, 4);

        veillerPendant(Duration.ofMinutes(1));

        verify(push).envoyer(eq(List.of(telephone)), contains("saturée"), any(), eq("/"));
    }

    @Test
    void veiller_oneDeviceFailing_doesNotStopTheOthers() {
        PushSubscription ordinateur = PushSubscription.builder().id(2L).langue("en").build();
        when(abonnements.desAdministrateurs()).thenReturn(List.of(telephone, ordinateur));
        veille.relireLesAppareils();
        doThrow(new IllegalStateException("base")).when(push).envoyer(eq(List.of(telephone)), any(), any(), any());
        connexions(10, 4);

        veillerPendant(Duration.ofMinutes(1));

        verify(push).envoyer(eq(List.of(ordinateur)), contains("saturated"), any(), eq("/"));
    }

    @Test
    void veiller_beforeTheFirstConnection_doesNothing() {
        when(base.getHikariPoolMXBean()).thenReturn(null);

        veille.veiller();

        verifyNoInteractions(push);
    }

    private void connexions(int prises, int enAttente) {
        when(reserve.getActiveConnections()).thenReturn(prises);
        when(reserve.getThreadsAwaitingConnection()).thenReturn(enAttente);
    }

    private void veillerPendant(Duration duree) {
        Instant fin = maintenant.plus(duree);
        while (!maintenant.isAfter(fin)) {
            veille.veiller();
            maintenant = maintenant.plus(PASSAGE);
        }
    }
}
