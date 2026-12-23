package com.kronos.chiron.nutrition.model;

import java.time.LocalTime;

public enum MomentRepas {
    PETIT_DEJEUNER, DEJEUNER, COLLATION, DINER;

    private static final int FIN_DU_MATIN = 11;
    private static final int FIN_DU_DEJEUNER = 15;
    private static final int DEBUT_DU_DINER = 18;

    public static MomentRepas a(LocalTime heure) {
        if (heure.getHour() < FIN_DU_MATIN) return PETIT_DEJEUNER;
        if (heure.getHour() < FIN_DU_DEJEUNER) return DEJEUNER;
        return heure.getHour() < DEBUT_DU_DINER ? COLLATION : DINER;
    }
}
