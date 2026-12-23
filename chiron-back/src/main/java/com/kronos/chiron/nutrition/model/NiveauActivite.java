package com.kronos.chiron.nutrition.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

@Getter
@RequiredArgsConstructor
public enum NiveauActivite {
    SEDENTAIRE(1.2), LEGER(1.375), MODERE(1.55), INTENSE(1.725);

    private final double facteur;
}
