package com.kronos.chiron.coach.tools;

import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.time.LocalDate;
import java.time.Period;
import java.util.ArrayList;
import java.util.List;

import static java.util.stream.Collectors.joining;

public final class PortraitAthlete {

    private PortraitAthlete() {
    }

    public static String complet(Utilisateur u, LocalDate aujourdhui) {
        List<String> traits = new ArrayList<>();
        if (u.getDateNaissance() != null) {
            traits.add(Period.between(u.getDateNaissance(), aujourdhui).getYears() + " ans");
        }
        if (u.getSexe() != null) traits.add(Ecrits.enClair(u.getSexe()));
        if (u.getTailleCm() != null) traits.add(Ecrits.entier(u.getTailleCm()) + " cm");
        if (u.getPoidsCorps() != null) traits.add(Ecrits.dixieme(u.getPoidsCorps()) + " kg");
        if (u.getPratique() != null) traits.add("pratique : " + Ecrits.enClair(u.getPratique()));
        if (u.getNiveauExperience() != null) traits.add("niveau " + Ecrits.enClair(u.getNiveauExperience()));
        if (u.getObjectifPrincipal() != null) traits.add("objectif " + Ecrits.enClair(u.getObjectifPrincipal()));
        if (u.getFrequenceVisee() != null) traits.add(u.getFrequenceVisee() + " séances visées par semaine");
        StringBuilder portrait = new StringBuilder("Athlète : ").append(u.getUsername());
        if (!traits.isEmpty()) portrait.append(", ").append(String.join(", ", traits));
        portrait.append(".");
        if (u.getMaterielDisponible() != null && !u.getMaterielDisponible().isEmpty()) {
            portrait.append("\nMatériel : ").append(u.getMaterielDisponible().stream().sorted().map(Ecrits::enClair)
                    .collect(joining(", "))).append(".");
        }
        if (!Ecrits.estVide(u.getBlessures())) portrait.append("\nBlessures : ").append(u.getBlessures().strip());
        if (!Ecrits.estVide(u.getPreferences())) {
            portrait.append("\nPréférences : ").append(u.getPreferences().strip());
        }
        if (!Boolean.TRUE.equals(u.getIsOnboarded())) {
            portrait.append("\nProfil incomplet : invite-le une fois à le remplir.");
        }
        return portrait.toString();
    }
}
