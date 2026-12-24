package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.tools.GuideTools.Partie;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.EnumSource;
import org.junit.jupiter.params.provider.NullSource;

import static org.assertj.core.api.Assertions.assertThat;

class GuideToolsTest {

    @ParameterizedTest
    @NullSource
    @EnumSource
    void expliquerFonctionnement_everyPart_hasAText(Partie partie) {
        assertThat(new GuideTools().expliquerFonctionnement(partie).texte()).isNotBlank();
    }
}
