package com.kronos.chiron.core.ia.persistence;

import com.kronos.chiron.core.ia.model.AppelIa;
import com.kronos.chiron.core.ia.model.IssueIa;
import com.kronos.chiron.core.ia.model.UsageIa;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.test.context.ActiveProfiles;

import java.math.BigDecimal;
import java.time.LocalDateTime;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class AppelIaRepositoryTest {

    private static final LocalDateTime MINUIT = LocalDateTime.of(2026, 12, 24, 0, 0);

    @Autowired
    private AppelIaRepository appels;

    @Test
    void consommation_countsOnlyTheAccountAndTheDay() {
        appels.save(appel(7L, MINUIT.plusHours(1), "0.001"));
        appels.save(appel(7L, MINUIT.plusHours(2), "0.002"));
        appels.save(appel(7L, MINUIT.minusHours(1), "0.500"));
        appels.save(appel(8L, MINUIT.plusHours(1), "0.500"));

        ConsommationIa jour = appels.consommation(7L, MINUIT);

        assertThat(jour.appels()).isEqualTo(2);
        assertThat(jour.coutUsd()).isEqualByComparingTo("0.003");
    }

    @Test
    void consommation_nothingYet_isZero() {
        assertThat(appels.consommation(7L, MINUIT).coutUsd()).isEqualByComparingTo("0");
    }

    @Test
    void purger_removesOnlyTheOldOnes() {
        appels.save(appel(7L, MINUIT.minusDays(91), "0"));
        appels.save(appel(7L, MINUIT, "0"));

        assertThat(appels.purger(MINUIT.minusDays(90))).isEqualTo(1);
        assertThat(appels.count()).isEqualTo(1);
    }

    private static AppelIa appel(Long utilisateurId, LocalDateTime date, String cout) {
        return AppelIa.builder().utilisateurId(utilisateurId).usage(UsageIa.CHAT).modele("m").issue(IssueIa.REUSSITE)
                .coutUsd(new BigDecimal(cout)).creeLe(date).build();
    }
}
