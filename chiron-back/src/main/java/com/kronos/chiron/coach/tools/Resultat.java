package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Retour;

import java.util.List;
import java.util.function.Supplier;

public record Resultat(String texte, Carte carte, Retour retour, ActionDto annulee, Supplier<Vue> vue) {

    public static Resultat lu(String texte) {
        return new Resultat(texte, null, null, null, null);
    }

    public static Resultat montre(String texte, Supplier<Vue> vue) {
        return new Resultat(texte, null, null, null, vue);
    }

    public static Resultat ecrit(String texte, Carte carte, Retour retour) {
        return new Resultat(texte, carte, retour, null, null);
    }

    public static Resultat annule(String texte, ActionDto annulee) {
        return new Resultat(texte, null, null, annulee, null);
    }

    public record Carte(String titre, List<String> lignes) {
    }

    public record Vue(String legende, List<byte[]> images) {
    }
}
