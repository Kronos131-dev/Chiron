package com.kronos.chiron.nutrition.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;
import java.util.function.Function;

@Getter
@RequiredArgsConstructor
public enum Nutriment {
    CALCIUM(Famille.MINERAL, "mg", 950, 950, Micronutriments::getCalcium), FER(Famille.MINERAL, "mg", 11, 16,
            Micronutriments::getFer), MAGNESIUM(Famille.MINERAL, "mg", 380, 300,
                    Micronutriments::getMagnesium), POTASSIUM(Famille.MINERAL, "mg", 3500, 3500,
                            Micronutriments::getPotassium), ZINC(Famille.MINERAL, "mg", 14, 11,
                                    Micronutriments::getZinc), SELENIUM(Famille.MINERAL, "µg", 70, 70,
                                            Micronutriments::getSelenium), IODE(Famille.MINERAL, "µg", 150, 150,
                                                    Micronutriments::getIode), VITAMINE_A(Famille.VITAMINE, "µg", 750,
                                                            650, Micronutriments::getVitamineA), VITAMINE_C(
                                                                    Famille.VITAMINE, "mg", 110, 110,
                                                                    Micronutriments::getVitamineC), VITAMINE_D(
                                                                            Famille.VITAMINE, "µg", 15, 15,
                                                                            Micronutriments::getVitamineD), VITAMINE_B9(
                                                                                    Famille.VITAMINE, "µg", 330, 330,
                                                                                    Micronutriments::getVitamineB9), VITAMINE_B12(
                                                                                            Famille.VITAMINE, "µg", 4,
                                                                                            4,
                                                                                            Micronutriments::getVitamineB12), OMEGA3_ALA(
                                                                                                    Famille.ACIDE_GRAS,
                                                                                                    "g", 2.8, 2.2,
                                                                                                    Micronutriments::getOmega3Ala), OMEGA3_EPA_DHA(
                                                                                                            Famille.ACIDE_GRAS,
                                                                                                            "g", 0.5,
                                                                                                            0.5,
                                                                                                            Micronutriments::getOmega3EpaDha);

    public enum Famille {
        MINERAL, VITAMINE, ACIDE_GRAS
    }

    private final Famille famille;
    private final String unite;
    private final double referenceHomme;
    private final double referenceFemme;
    private final Function<Micronutriments, Double> lecture;

    public Double lire(Micronutriments micronutriments) {
        return micronutriments == null ? null : lecture.apply(micronutriments);
    }
}
