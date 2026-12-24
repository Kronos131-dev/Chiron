package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.SourceAliment;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;

import static org.assertj.core.api.Assertions.assertThat;

class CuissonTest {

    @ParameterizedTest
    @CsvSource(delimiter = '|', value = {
            "Riz blanc, cru | 200 | 80",
            "Pâtes sèches, standard, crues | 250 | 100",
            "Pâtes fraîches, aux oeufs, crues | 180 | 100",
            "Lentille verte, sèche | 240 | 100",
            "Pois chiche, sec | 120 | 50",
            "Poulet, filet sans peau cru | 150 | 200",
            "Saumon, élevage, cru | 120 | 160",
            "Oeuf cru | 100 | 100",
            "Haricot vert, cru | 200 | 200",
            "Brocoli, cru | 200 | 200",
            "Farine de riz | 100 | 100",
            "Huile d'olive vierge extra | 10 | 10"})
    void masseCrue_cookedWeight_isBroughtBackToRaw(String nom, double cuits, double crus) {
        assertThat(Cuisson.masseCrue(AlimentDto.de(CiqualDeLaMigration.nomme(nom)), cuits)).isEqualTo(crus);
    }

    @Test
    void masseCrue_productOfTheAthlete_isLeftAsIs() {
        Aliment rizEnSachet = Aliment.builder().id(1L).nom("Riz cru express").source(SourceAliment.PERSONNEL).build();

        assertThat(Cuisson.masseCrue(AlimentDto.de(rizEnSachet), 200)).isEqualTo(200);
    }

    @Test
    void gonfle_onlyStarchesAndDryLegumes() {
        assertThat(Cuisson.gonfle(AlimentDto.de(CiqualDeLaMigration.nomme("Quinoa, cru")))).isTrue();
        assertThat(Cuisson.gonfle(AlimentDto.de(CiqualDeLaMigration.nomme("Poulet, filet sans peau cru")))).isFalse();
    }
}
