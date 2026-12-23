package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.model.ButNutrition;
import com.kronos.chiron.nutrition.model.NiveauActivite;
import com.kronos.chiron.utilisateur.model.Sexe;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.Test;

import java.time.LocalDate;

import static org.assertj.core.api.Assertions.assertThat;

class CalculObjectifTest {

    private static final LocalDate JOUR = LocalDate.of(2026, 6, 1);

    private static Utilisateur athlete() {
        return Utilisateur.builder().poidsCorps(80.0).tailleCm(180.0).sexe(Sexe.HOMME)
                .dateNaissance(LocalDate.of(1996, 1, 1)).build();
    }

    @Test
    void calculer_maintenance_followsMifflinStJeor() {
        MacrosDto cible = CalculObjectif.calculer(athlete(), NiveauActivite.MODERE, ButNutrition.MAINTIEN, JOUR);

        assertThat(cible.kcal()).isEqualTo(Math.round((800 + 1125 - 150 + 5) * 1.55));
        assertThat(cible.proteines()).isEqualTo(128);
        assertThat(cible.proteines() * 4 + cible.glucides() * 4 + cible.lipides() * 9)
                .isCloseTo(cible.kcal(), org.assertj.core.data.Offset.offset(12.0));
    }

    @Test
    void calculer_incompleteProfile_returnsNothingAndNamesWhatIsMissing() {
        Utilisateur sansTaille = athlete();
        sansTaille.setTailleCm(null);

        assertThat(CalculObjectif.calculer(sansTaille, NiveauActivite.LEGER, ButNutrition.PERTE, JOUR)).isNull();
        assertThat(CalculObjectif.manquants(sansTaille)).containsExactly("taille");
    }
}
