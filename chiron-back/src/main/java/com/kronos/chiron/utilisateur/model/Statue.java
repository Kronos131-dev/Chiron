package com.kronos.chiron.utilisateur.model;

public enum Statue {
    ACHILLE, ATALANTE;

    public static Statue parDefaut(Sexe sexe) {
        return sexe == Sexe.FEMME ? ATALANTE : ACHILLE;
    }
}
