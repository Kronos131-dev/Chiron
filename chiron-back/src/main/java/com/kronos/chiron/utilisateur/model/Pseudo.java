package com.kronos.chiron.utilisateur.model;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;

public final class Pseudo {

    private Pseudo() {
    }

    public static String exiger(String saisie) {
        String pseudo = saisie == null ? "" : saisie.strip();
        if (pseudo.isEmpty()) throw badRequest("Le pseudo est vide");
        if (pseudo.contains("@")) {
            throw badRequest("Le pseudo est visible par tous : il ne peut pas être une adresse email");
        }
        return pseudo;
    }
}
