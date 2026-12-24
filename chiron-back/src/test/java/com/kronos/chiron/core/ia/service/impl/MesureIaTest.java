package com.kronos.chiron.core.ia.service.impl;

import com.kronos.chiron.core.ia.model.AppelIa;
import com.kronos.chiron.core.ia.model.UsageIa;
import com.kronos.chiron.core.ia.persistence.AppelIaRepository;
import com.kronos.chiron.core.ia.persistence.ConsommationIa;
import org.junit.jupiter.api.Test;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.web.ErrorResponseException;

import java.math.BigDecimal;
import java.time.Clock;
import java.time.Instant;
import java.time.LocalDateTime;
import java.time.ZoneId;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

class MesureIaTest {

    private static final LocalDateTime MINUIT = LocalDateTime.of(2026, 12, 24, 0, 0);

    private final AppelIaRepository appels = mock(AppelIaRepository.class);
    private final MesureIaImpl mesure = new MesureIaImpl(appels,
            Clock.fixed(Instant.parse("2026-12-24T10:00:00Z"), ZoneId.of("Europe/Paris")), 300, new BigDecimal("0.30"));

    @Test
    void verifierQuota_belowBothLimits_letsTheCallThrough() {
        when(appels.consommation(7L, MINUIT)).thenReturn(new ConsommationIa(299, new BigDecimal("0.29")));

        assertThatCode(() -> mesure.verifierQuota(7L)).doesNotThrowAnyException();
    }

    @Test
    void verifierQuota_tooManyCallsOrTooExpensive_isRefused() {
        when(appels.consommation(7L, MINUIT)).thenReturn(new ConsommationIa(300, BigDecimal.ZERO),
                new ConsommationIa(3, new BigDecimal("0.30")));

        for (int i = 0; i < 2; i++) {
            assertThatThrownBy(() -> mesure.verifierQuota(7L)).isInstanceOfSatisfying(ErrorResponseException.class,
                    e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.TOO_MANY_REQUESTS));
        }
    }

    @Test
    void verifierQuota_noAccount_asksNothing() {
        mesure.verifierQuota(null);

        verifyNoInteractions(appels);
    }

    // WHY: une mesure perdue ne doit jamais faire perdre la réponse du coach.
    @Test
    void noter_databaseRefusal_isSwallowed() {
        when(appels.save(any())).thenThrow(new DataIntegrityViolationException("compte supprimé"));

        assertThatCode(() -> mesure.noter(AppelIa.builder().usage(UsageIa.CHAT).build())).doesNotThrowAnyException();
    }

    @Test
    void purger_keepsNinetyDays() {
        mesure.purger();

        verify(appels).purger(LocalDateTime.of(2026, 9, 25, 11, 0));
    }
}
