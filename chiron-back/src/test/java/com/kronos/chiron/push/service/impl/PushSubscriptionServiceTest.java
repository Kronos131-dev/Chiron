package com.kronos.chiron.push.service.impl;

import com.kronos.chiron.push.dto.PushSubscriptionKeysDto;
import com.kronos.chiron.push.dto.PushSubscriptionRequestDto;
import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.push.persistence.PushSubscriptionRepository;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class PushSubscriptionServiceTest {

    private static final PushSubscriptionKeysDto CLES = new PushSubscriptionKeysDto("p", "a");

    @Mock
    private PushSubscriptionRepository depot;

    private final Utilisateur athlete = Utilisateur.builder().id(7L).build();
    private PushSubscriptionServiceImpl abonnements;

    @BeforeEach
    void setUp() {
        abonnements = new PushSubscriptionServiceImpl(depot);
    }

    @ParameterizedTest
    @ValueSource(strings = {"https://fcm.googleapis.com/fcm/send/x",
            "https://updates.push.services.mozilla.com/wpush/x",
            "https://web.push.apple.com/x", "https://db5p.notify.windows.com/w/?token=x"})
    void enregistrer_knownPushService_keepsTheConsentAndTheLanguage(String adresse) {
        when(depot.findByEndpoint(adresse)).thenReturn(Optional.empty());

        abonnements.enregistrer(athlete, new PushSubscriptionRequestDto(adresse, CLES, "en"));

        ArgumentCaptor<PushSubscription> garde = ArgumentCaptor.forClass(PushSubscription.class);
        verify(depot).save(garde.capture());
        assertThat(garde.getValue().isBilanHebdo()).isTrue();
        assertThat(garde.getValue().getLangue()).isEqualTo("en");
        assertThat(garde.getValue().getUtilisateur()).isSameAs(athlete);
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"http://fcm.googleapis.com/x", "https://localhost/x", "https://169.254.169.254/latest",
            "https://fcm.googleapis.com.attaquant.test/x", "https://fcm.googleapis.com@interne/x",
            "https://fcm.googleapis.com:8080/x", "https://notify.windows.com.attaquant.test/", "pas une adresse"})
    void enregistrer_anyOtherAddress_isRefused(String adresse) {
        assertThatThrownBy(() -> abonnements.enregistrer(athlete, new PushSubscriptionRequestDto(adresse, CLES, "fr")))
                .hasMessageContaining("notification");
        verify(depot, never()).save(any());
    }

    @Test
    void enregistrer_unknownLanguage_fallsBackToFrench() {
        String adresse = "https://web.push.apple.com/x";
        PushSubscription ancien = PushSubscription.builder().endpoint(adresse).langue("en").build();
        when(depot.findByEndpoint(adresse)).thenReturn(Optional.of(ancien));

        abonnements.enregistrer(athlete, new PushSubscriptionRequestDto(adresse, CLES, null));

        assertThat(ancien.getLangue()).isEqualTo("fr");
        assertThat(ancien.isBilanHebdo()).isTrue();
    }
}
