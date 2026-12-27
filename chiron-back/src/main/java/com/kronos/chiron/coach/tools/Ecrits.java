package com.kronos.chiron.coach.tools;

import com.kronos.chiron.nutrition.dto.MacrosDto;

import java.time.DateTimeException;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.Arrays;
import java.util.Locale;
import java.util.Map;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static java.util.Map.entry;
import static java.util.stream.Collectors.joining;

public final class Ecrits {

    private static final DateTimeFormatter JOUR = DateTimeFormatter.ofPattern("EEE yyyy-MM-dd", Locale.FRANCE);

    private static final DateTimeFormatter JOUR_COURT = DateTimeFormatter.ofPattern("EEE d MMM", Locale.FRANCE);
    private static final Map<String, String> ACCENTUES = Map.ofEntries(entry("epaules", "épaules"),
            entry("trapezes", "trapèzes"), entry("halteres", "haltères"), entry("elastique", "élastique"),
            entry("medecine", "médecine"), entry("debutant", "débutant"), entry("intermediaire", "intermédiaire"),
            entry("avance", "avancé"), entry("dejeuner", "déjeuner"), entry("diner", "dîner"),
            entry("preference", "préférence"), entry("sante", "santé"), entry("generale", "générale"),
            entry("velo", "vélo"), entry("sedentaire", "sédentaire"), entry("leger", "légère"),
            entry("legere", "légère"), entry("moderee", "modérée"), entry("modere", "modérée"));

    private Ecrits() {
    }

    public static String jour(LocalDate jour) {
        return jour.format(JOUR);
    }

    public static String jourCourt(LocalDate jour) {
        return jour.format(JOUR_COURT);
    }

    public static String capitale(String texte) {
        return texte.isEmpty() ? texte : texte.substring(0, 1).toUpperCase(Locale.FRANCE) + texte.substring(1);
    }

    public static String entier(double valeur) {
        return String.format(Locale.FRANCE, "%.0f", valeur);
    }

    public static String dixieme(double valeur) {
        return String.format(Locale.FRANCE, "%.1f", valeur);
    }

    public static String centieme(double valeur) {
        return String.format(Locale.FRANCE, "%.2f", valeur);
    }

    public static String signe(double valeur) {
        return String.format(Locale.FRANCE, "%+.1f", valeur);
    }

    public static String enClair(Enum<?> valeur) {
        return enClair(valeur.name());
    }

    public static String enClair(String valeur) {
        return Arrays.stream(valeur.toLowerCase(Locale.ROOT).split("_"))
                .map(mot -> ACCENTUES.getOrDefault(mot, mot))
                .collect(joining(" "));
    }

    public static String macros(MacrosDto m) {
        return entier(m.kcal()) + " kcal, P " + entier(m.proteines()) + " g, G " + entier(m.glucides()) + " g, L "
                + entier(m.lipides()) + " g" + (m.fibres() == null ? "" : ", fibres " + entier(m.fibres()) + " g");
    }

    public static LocalDate lireJour(String date, LocalDate parDefaut) {
        if (estVide(date)) return parDefaut;
        try {
            return LocalDate.parse(date.strip());
        } catch (DateTimeException e) {
            throw badRequest("Date « " + date + " » illisible : utilise AAAA-MM-JJ.");
        }
    }

    public static LocalDate lireJourPasse(String date, LocalDate aujourdhui) {
        LocalDate jour = lireJour(date, aujourdhui);
        if (jour.isAfter(aujourdhui)) throw badRequest("Cette date est dans le futur.");
        return jour;
    }

    public static int fenetre(Integer jours, int parDefaut, int max) {
        return jours == null || jours <= 0 ? parDefaut : Math.min(jours, max);
    }

    public static boolean estVide(String texte) {
        return texte == null || texte.isBlank();
    }
}
