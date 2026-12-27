package com.kronos.chiron.video.service;

import org.junit.jupiter.api.Test;
import org.springframework.web.util.UriComponentsBuilder;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Map;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class LienVideoTest {

    private static final Instant DEPART = Instant.parse("2026-12-27T10:00:00Z");

    private final AtomicReference<Instant> maintenant = new AtomicReference<>(DEPART);
    private final Clock horloge = horloge();
    private final LienVideo liens = new LienVideo("chiron-sanctuaire.fr", horloge);

    @Test
    void ouvre_freshLink_opensItsVideoOnly() {
        Map<String, String> lien = parametres(liens.relatif(12L));

        assertThat(liens.ouvre(12L, Long.parseLong(lien.get("expire")), lien.get("signature"))).isTrue();
        assertThat(liens.ouvre(13L, Long.parseLong(lien.get("expire")), lien.get("signature"))).isFalse();
    }

    @Test
    void ouvre_afterAnHour_isRefused() {
        Map<String, String> lien = parametres(liens.relatif(12L));

        maintenant.set(DEPART.plus(Duration.ofMinutes(61)));

        assertThat(liens.ouvre(12L, Long.parseLong(lien.get("expire")), lien.get("signature"))).isFalse();
    }

    @Test
    void ouvre_extendedByHand_isRefused() {
        Map<String, String> lien = parametres(liens.relatif(12L));

        assertThat(liens.ouvre(12L, Long.parseLong(lien.get("expire")) + 3600, lien.get("signature"))).isFalse();
        assertThat(liens.ouvre(12L, Long.parseLong(lien.get("expire")), "")).isFalse();
    }

    @Test
    void complet_siteWithoutProtocol_isAnAddressAnAssistantCanOpen() {
        assertThat(liens.complet(12L)).startsWith("https://chiron-sanctuaire.fr/api/videos/fichier/12?expire=")
                .contains("ngsw-bypass");
    }

    private static Map<String, String> parametres(String lien) {
        return UriComponentsBuilder.fromUriString(lien).build().getQueryParams().toSingleValueMap();
    }

    private Clock horloge() {
        Clock clock = mock(Clock.class);
        when(clock.instant()).thenAnswer(appel -> maintenant.get());
        when(clock.getZone()).thenReturn(ZoneOffset.UTC);
        return clock;
    }
}
