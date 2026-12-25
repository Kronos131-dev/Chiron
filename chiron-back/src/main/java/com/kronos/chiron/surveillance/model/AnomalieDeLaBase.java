package com.kronos.chiron.surveillance.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.time.Duration;

@Getter
@RequiredArgsConstructor
public enum AnomalieDeLaBase {

    SATURATION(Duration.ofSeconds(10), "Chiron : la base est saturée",
            "Des écrans attendent leur tour depuis plus de 10 secondes. L'application peut se figer.",
            "Chiron: the database is saturated",
            "Screens have been waiting for over 10 seconds. The app may freeze."),

    // WHY: au repos, aucune connexion n'est prise. Une seule qui ne revient jamais ne se voit pas à
    // l'écran, et l'application s'arrête le jour où la dernière libre se perd à son tour.
    FUITE(Duration.ofMinutes(10), "Chiron : une connexion à la base ne revient pas",
            "Elle est prise depuis plus de 10 minutes. Tout marche encore, mais la réserve s'épuise.",
            "Chiron: a database connection is not coming back",
            "It has been held for over 10 minutes. Everything still works, but the pool is running out.");

    private final Duration tolerance;
    private final String titreFr;
    private final String corpsFr;
    private final String titreEn;
    private final String corpsEn;

    public String titre(String langue) {
        return "en".equals(langue) ? titreEn : titreFr;
    }

    public String corps(String langue) {
        return "en".equals(langue) ? corpsEn : corpsFr;
    }
}
