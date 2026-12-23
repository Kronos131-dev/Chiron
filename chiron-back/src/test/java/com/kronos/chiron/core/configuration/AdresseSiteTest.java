package com.kronos.chiron.core.configuration;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

class AdresseSiteTest {

    @ParameterizedTest
    @CsvSource({
            "chiron-sanctuaire.fr, https://chiron-sanctuaire.fr",
            "chiron-sanctuaire.fr/, https://chiron-sanctuaire.fr",
            "https://chiron-sanctuaire.fr, https://chiron-sanctuaire.fr",
            "https://chiron-sanctuaire.fr/chat/, https://chiron-sanctuaire.fr",
            "http://localhost:4200, http://localhost:4200"
    })
    void origine_anyConfiguredForm_isACompleteAddress(String configuree, String attendue) {
        assertThat(AdresseSite.origine(configuree)).isEqualTo(attendue);
    }
}
