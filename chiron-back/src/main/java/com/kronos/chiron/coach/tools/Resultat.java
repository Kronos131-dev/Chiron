package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Retour;

import java.util.List;

public record Resultat(String texte, Carte carte, Retour retour, ActionDto annulee) {

    public static Resultat lu(String texte) {
        return new Resultat(texte, null, null, null);
    }

    public static Resultat ecrit(String texte, Carte carte, Retour retour) {
        return new Resultat(texte, carte, retour, null);
    }

    public static Resultat annule(String texte, ActionDto annulee) {
        return new Resultat(texte, null, null, annulee);
    }

    public record Carte(String titre, List<String> lignes) {
    }
}
