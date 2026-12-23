package com.kronos.chiron.nutrition.model;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import lombok.*;

@Embeddable
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Micronutriments {

    @Column(name = "calcium")
    private Double calcium;

    @Column(name = "fer")
    private Double fer;

    @Column(name = "magnesium")
    private Double magnesium;

    @Column(name = "potassium")
    private Double potassium;

    @Column(name = "zinc")
    private Double zinc;

    @Column(name = "selenium")
    private Double selenium;

    @Column(name = "iode")
    private Double iode;

    @Column(name = "vitamine_a")
    private Double vitamineA;

    @Column(name = "vitamine_c")
    private Double vitamineC;

    @Column(name = "vitamine_d")
    private Double vitamineD;

    @Column(name = "vitamine_b9")
    private Double vitamineB9;

    @Column(name = "vitamine_b12")
    private Double vitamineB12;

    @Column(name = "omega3_ala")
    private Double omega3Ala;

    @Column(name = "omega3_epa_dha")
    private Double omega3EpaDha;
}
