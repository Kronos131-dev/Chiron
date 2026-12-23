package com.kronos.chiron.core.configuration;

public final class AdresseSite {

    private AdresseSite() {
    }

    // WHY: en production, FRONTEND_URL a été saisi sans protocole. Un lien d'email sans protocole ne
    // s'ouvre pas, et un client OAuth refuse un émetteur qui n'est pas une adresse complète.
    public static String origine(String configuree) {
        String adresse = configuree.strip();
        String complete = adresse.matches("(?i)^https?://.*") ? adresse : "https://" + adresse;
        return complete.replaceAll("/+$", "").replaceAll("/(chat|login|register)$", "");
    }
}
