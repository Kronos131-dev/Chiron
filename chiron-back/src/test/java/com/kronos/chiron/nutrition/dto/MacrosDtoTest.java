package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.Aliment;
import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class MacrosDtoTest {

    @Test
    void plus_unknownFibres_keepsTheKnownPart() {
        MacrosDto lentilles = MacrosDto.de(aliment(12.5), 200);
        MacrosDto platEstime = MacrosDto.de(aliment(null), 300);

        assertThat(lentilles.plus(platEstime).fibres()).isEqualTo(25);
        assertThat(platEstime.plus(lentilles).fibres()).isEqualTo(25);
    }

    @Test
    void plus_nothingKnown_staysUnknownRatherThanZero() {
        assertThat(MacrosDto.AUCUN.plus(MacrosDto.de(aliment(null), 300)).arrondis().fibres()).isNull();
    }

    private static Aliment aliment(Double fibres) {
        return Aliment.builder().kcal(100).proteines(1).glucides(1).lipides(1).fibres(fibres).build();
    }
}
