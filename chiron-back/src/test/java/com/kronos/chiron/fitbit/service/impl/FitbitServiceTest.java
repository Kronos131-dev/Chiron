package com.kronos.chiron.fitbit.service.impl;

import com.kronos.chiron.core.TransactionsTemoin;
import com.kronos.chiron.fitbit.client.FitbitClient;
import com.kronos.chiron.fitbit.dto.FitbitDashboardDto;
import com.kronos.chiron.fitbit.dto.FitbitLinkStatus;
import com.kronos.chiron.fitbit.service.FitbitAuthSessionStore;
import com.kronos.chiron.fitbit.service.FitbitService;
import com.kronos.chiron.sante.service.SanteEffacementService;
import com.kronos.chiron.sante.service.SanteSyncService;

import org.mockito.Spy;

import java.time.ZoneId;

import java.time.Clock;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.core.security.ReponseUnique;
import com.kronos.chiron.core.security.TokenCipherService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.springframework.beans.factory.ObjectProvider;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.LocalDateTime;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.*;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class FitbitServiceTest {

    @Mock
    private UtilisateurRepository utilisateurRepository;
    @Mock
    private FitbitClient fitbitClient;
    @Mock
    private TokenCipherService tokenCipher;
    @Mock
    private FitbitAuthSessionStore authSessionStore;
    @Mock
    private ObjectProvider<SanteSyncService> santeSyncServiceProvider;
    @Mock
    private SanteSyncService santeSyncService;
    @Mock
    private SanteEffacementService santeEffacementService;

    @Spy
    private TransactionsTemoin transactions = new TransactionsTemoin();
    @Spy
    private Clock clock = Clock.system(ZoneId.of("Europe/Paris"));

    @InjectMocks
    private FitbitServiceImpl fitbitService;

    private Utilisateur user;

    @BeforeEach
    void setUp() {
        user = Utilisateur.builder().id(1L).username("athlete").build();
        when(utilisateurRepository.findByUsername("athlete")).thenReturn(Optional.of(user));
        when(santeSyncServiceProvider.getIfAvailable()).thenReturn(santeSyncService);
    }

    @Test
    void unlink_parDefaut_revoqueChezGoogleEtGardeLesDonnees() {
        // Given
        user.setFitbitRefreshTokenEncrypted("enc-refresh");
        when(tokenCipher.decrypt("enc-refresh")).thenReturn("plain-refresh");

        // When
        fitbitService.unlink("athlete", false);

        // Then
        verify(fitbitClient).revoquer("plain-refresh");
        verify(santeEffacementService, never()).effacer(any());
        assertThat(user.getFitbitRefreshTokenEncrypted()).isNull();
    }

    @Test
    void unlink_googleInjoignable_deliEtEffaceQuandMeme() {
        // Given
        user.setFitbitRefreshTokenEncrypted("enc-refresh");
        when(tokenCipher.decrypt("enc-refresh")).thenReturn("plain-refresh");
        doThrow(new IllegalStateException("panne")).when(fitbitClient).revoquer(anyString());

        // When
        fitbitService.unlink("athlete", true);

        // Then
        verify(santeEffacementService).effacer(user);
        assertThat(user.getFitbitRefreshTokenEncrypted()).isNull();
    }

    @Test
    void getValidToken_googleRepond_aucuneTransactionNEstOuverte() {
        // Given
        AtomicBoolean ouvertePendantLAppel = new AtomicBoolean(true);
        user.setFitbitAccessTokenEncrypted("old-access");
        user.setFitbitRefreshTokenEncrypted("enc-old-refresh");
        user.setFitbitTokenExpiresAt(LocalDateTime.now(clock).minusMinutes(5));
        when(tokenCipher.decrypt("enc-old-refresh")).thenReturn("old-refresh");
        when(tokenCipher.encrypt(anyString())).thenReturn("enc");
        when(fitbitClient.refresh("old-refresh")).thenAnswer(appel -> {
            ouvertePendantLAppel.set(transactions.ouverte());
            return new FitbitClient.TokenResponse("a", "r", 28800L, "activity", "FBUSER", null);
        });

        // When
        fitbitService.getValidToken("athlete");

        // Then
        assertThat(ouvertePendantLAppel).isFalse();
    }

    @Test
    void handleCallback_success_rattrapeLHistoriqueUneFoisLesJetonsEnregistres() {
        // Given
        AtomicBoolean ouvertePendantLeRattrapage = new AtomicBoolean(true);
        relier(null);
        doAnswer(appel -> {
            ouvertePendantLeRattrapage.set(transactions.ouverte());
            return null;
        }).when(santeSyncService).ensureBackfillAsync("athlete");

        // When
        fitbitService.handleCallback("code", "good-state");

        // Then
        verify(santeSyncService).ensureBackfillAsync("athlete");
        assertThat(ouvertePendantLeRattrapage).isFalse();
    }

    @Test
    void getValidToken_returnsStoredTokenWhenStillValid() {
        user.setFitbitAccessTokenEncrypted("enc-access");
        user.setFitbitRefreshTokenEncrypted("enc-refresh");
        user.setFitbitTokenExpiresAt(LocalDateTime.now(clock).plusHours(2));
        when(tokenCipher.decrypt("enc-access")).thenReturn("plain-access");

        assertThat(fitbitService.getValidToken("athlete")).isEqualTo("plain-access");
        verify(fitbitClient, never()).refresh(anyString());
    }

    @Test
    void getValidToken_refreshesWhenExpired_andPersistsRotatedTokens() {
        user.setFitbitAccessTokenEncrypted("old-access");
        user.setFitbitRefreshTokenEncrypted("enc-old-refresh");
        user.setFitbitTokenExpiresAt(LocalDateTime.now(clock).minusMinutes(5));
        when(tokenCipher.decrypt("enc-old-refresh")).thenReturn("old-refresh");
        when(tokenCipher.encrypt("new-access")).thenReturn("enc-new-access");
        when(tokenCipher.encrypt("new-refresh")).thenReturn("enc-new-refresh");
        when(fitbitClient.refresh("old-refresh")).thenReturn(
                new FitbitClient.TokenResponse("new-access", "new-refresh", 28800L, "activity", "FBUSER", null));

        String token = fitbitService.getValidToken("athlete");

        assertThat(token).isEqualTo("new-access");
        assertThat(user.getFitbitAccessTokenEncrypted()).isEqualTo("enc-new-access");
        assertThat(user.getFitbitRefreshTokenEncrypted()).isEqualTo("enc-new-refresh");
        verify(utilisateurRepository).save(user);
    }

    @Test
    void getValidToken_clearsLinkWhenRefreshRejected() {
        user.setFitbitAccessTokenEncrypted("old-access");
        user.setFitbitRefreshTokenEncrypted("enc-old-refresh");
        user.setFitbitTokenExpiresAt(LocalDateTime.now(clock).minusMinutes(5));
        when(tokenCipher.decrypt("enc-old-refresh")).thenReturn("old-refresh");
        when(fitbitClient.refresh("old-refresh"))
                .thenThrow(new FitbitClient.FitbitUnauthorizedException("refused"));

        assertThatThrownBy(() -> fitbitService.getValidToken("athlete"))
                .isInstanceOf(FitbitService.ExpiredException.class);
        assertThat(user.getFitbitAccessTokenEncrypted()).isNull();
        assertThat(user.getFitbitRefreshTokenEncrypted()).isNull();
    }

    @Test
    void getValidToken_throwsNotLinkedWhenNoTokens() {
        assertThatThrownBy(() -> fitbitService.getValidToken("athlete"))
                .isInstanceOf(FitbitService.NotLinkedException.class);
    }

    @Test
    void handleCallback_unknownState_throwsInvalidState() {
        when(authSessionStore.find("bad-state")).thenReturn(null);

        assertThatThrownBy(() -> fitbitService.handleCallback("code", "bad-state"))
                .isInstanceOf(FitbitService.InvalidStateException.class);
    }

    @Test
    void handleCallback_success_triggersSanteBackfill() {
        when(authSessionStore.find("good-state"))
                .thenReturn(new FitbitAuthSessionStore.PendingAuth(1L, "verifier", java.time.Instant.now(),
                        new ReponseUnique<>()));
        when(utilisateurRepository.findById(1L)).thenReturn(Optional.of(user));
        when(fitbitClient.exchangeCode("code", "verifier"))
                .thenReturn(new FitbitClient.TokenResponse("access", "refresh", 28800L, "activity", null, null));
        when(tokenCipher.encrypt(anyString())).thenReturn("enc");

        fitbitService.handleCallback("code", "good-state");

        verify(santeSyncService).ensureBackfillAsync("athlete");
    }

    @Test
    void handleCallback_autorisationTemporaire_annonceSaDateDeFin() {
        // Given
        relier(604_800L);

        // When
        FitbitLinkStatus status = fitbitService.handleCallback("code", "good-state");

        // Then
        assertThat(status.expireLe()).isCloseTo(LocalDateTime.now(clock).plusDays(7),
                within(1, java.time.temporal.ChronoUnit.MINUTES));
    }

    @Test
    void handleCallback_autorisationDurable_effaceLAncienneDateDeFin() {
        // Given
        user.setFitbitAutorisationExpireAt(LocalDateTime.now(clock));
        relier(null);

        // When
        FitbitLinkStatus status = fitbitService.handleCallback("code", "good-state");

        // Then
        assertThat(status.expireLe()).isNull();
    }

    @Test
    void handleCallback_memeRetourOuvertDeuxFois_neRedemandeRienAGoogle() {
        // Given
        relier(null);

        // When
        FitbitLinkStatus premier = fitbitService.handleCallback("code", "good-state");
        FitbitLinkStatus second = fitbitService.handleCallback("code", "good-state");

        // Then
        assertThat(second).isEqualTo(premier);
        verify(fitbitClient).exchangeCode("code", "verifier");
    }

    private void relier(Long finDansSecondes) {
        when(authSessionStore.find("good-state"))
                .thenReturn(new FitbitAuthSessionStore.PendingAuth(1L, "verifier", java.time.Instant.now(),
                        new ReponseUnique<>()));
        when(utilisateurRepository.findById(1L)).thenReturn(Optional.of(user));
        when(fitbitClient.exchangeCode("code", "verifier"))
                .thenReturn(new FitbitClient.TokenResponse("a", "r", 28800L, "activity", null, finDansSecondes));
        when(tokenCipher.encrypt(anyString())).thenReturn("enc");
    }

    @Test
    void handleCallback_noSanteSyncServiceAvailable_doesNotThrow() {
        when(authSessionStore.find("good-state"))
                .thenReturn(new FitbitAuthSessionStore.PendingAuth(1L, "verifier", java.time.Instant.now(),
                        new ReponseUnique<>()));
        when(utilisateurRepository.findById(1L)).thenReturn(Optional.of(user));
        when(fitbitClient.exchangeCode("code", "verifier"))
                .thenReturn(new FitbitClient.TokenResponse("access", "refresh", 28800L, "activity", null, null));
        when(tokenCipher.encrypt(anyString())).thenReturn("enc");
        when(santeSyncServiceProvider.getIfAvailable()).thenReturn(null);

        assertThatCode(() -> fitbitService.handleCallback("code", "good-state")).doesNotThrowAnyException();
    }

    @Test
    void getStatus_reportsLinkedWhenTokensPresent() {
        user.setFitbitRefreshTokenEncrypted("enc-refresh");
        user.setFitbitUserId("FBUSER");

        FitbitLinkStatus status = fitbitService.getStatus("athlete");

        assertThat(status.linked()).isTrue();
        assertThat(status.fitbitUserId()).isEqualTo("FBUSER");
    }

    @Test
    void getDashboard_dataCallForbidden_keepsLinkAndReportsUnavailable() {
        user.setFitbitAccessTokenEncrypted("enc-access");
        user.setFitbitRefreshTokenEncrypted("enc-refresh");
        user.setFitbitTokenExpiresAt(LocalDateTime.now(clock).plusHours(2));
        when(tokenCipher.decrypt("enc-access")).thenReturn("plain-access");
        when(fitbitClient.rollUpDailySteps(eq("plain-access"), any(), any()))
                .thenThrow(new FitbitClient.FitbitUnavailableException("Accès Google Health refusé (403)"));

        FitbitDashboardDto dto = fitbitService.getDashboard("athlete", 7);

        assertThat(dto.linked()).isTrue();
        assertThat(dto.needsReconnect()).isFalse();
        assertThat(dto.dataAvailable()).isFalse();
        // Cœur du bug : un échec d'appel data ne doit PAS effacer les tokens OAuth.
        assertThat(user.getFitbitAccessTokenEncrypted()).isEqualTo("enc-access");
        assertThat(user.getFitbitRefreshTokenEncrypted()).isEqualTo("enc-refresh");
    }

    @Test
    void getDashboard_dataCallUnauthorized_keepsLink() {
        user.setFitbitAccessTokenEncrypted("enc-access");
        user.setFitbitRefreshTokenEncrypted("enc-refresh");
        user.setFitbitTokenExpiresAt(LocalDateTime.now(clock).plusHours(2));
        when(tokenCipher.decrypt("enc-access")).thenReturn("plain-access");
        when(fitbitClient.rollUpDailySteps(eq("plain-access"), any(), any()))
                .thenThrow(new FitbitClient.FitbitUnauthorizedException("Token Google Health rejeté (401)"));

        FitbitDashboardDto dto = fitbitService.getDashboard("athlete", 7);

        assertThat(dto.needsReconnect()).isFalse();
        assertThat(dto.dataAvailable()).isFalse();
        // Un 401 sur un appel data ne révoque pas le grant : le refresh token survit.
        assertThat(user.getFitbitRefreshTokenEncrypted()).isEqualTo("enc-refresh");
    }
}
