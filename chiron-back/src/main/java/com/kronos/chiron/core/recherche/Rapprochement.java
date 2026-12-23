package com.kronos.chiron.core.recherche;

import java.text.Normalizer;
import java.util.Arrays;
import java.util.List;
import java.util.Set;

public final class Rapprochement {

    private static final Set<String> MOTS_VIDES = Set.of("a", "au", "aux", "d", "de", "des", "du", "en", "l", "la",
            "le", "les", "un", "une", "the", "of", "with", "on");
    private static final int LONGUEUR_TOLERANTE = 5;

    private Rapprochement() {
    }

    public static String normaliser(String texte) {
        if (texte == null) return "";
        return Normalizer.normalize(texte, Normalizer.Form.NFD)
                .replaceAll("\\p{M}+", "")
                .toLowerCase()
                .replace("œ", "oe")
                .replaceAll("[^a-z0-9]+", " ")
                .trim();
    }

    public static List<String> motsUtiles(String normalise) {
        return Arrays.stream(normalise.split(" "))
                .filter(m -> !m.isEmpty() && !MOTS_VIDES.contains(m))
                .toList();
    }

    public static int fautes(List<String> cherches, List<String> mots) {
        int total = 0;
        for (String cherche : cherches) {
            if (mots.stream().anyMatch(m -> contient(m, cherche))) continue;
            if (mots.stream().noneMatch(m -> presque(m, cherche))) return -1;
            total++;
        }
        return total;
    }

    private static boolean contient(String mot, String cherche) {
        return mot.startsWith(cherche) || (cherche.length() >= 4 && mot.contains(cherche))
                || (cherche.length() >= 4 && cherche.endsWith("s")
                        && mot.startsWith(cherche.substring(0, cherche.length() - 1)));
    }

    private static boolean presque(String mot, String cherche) {
        if (cherche.length() < LONGUEUR_TOLERANTE || Math.abs(mot.length() - cherche.length()) > 1) return false;
        int i = 0;
        while (i < mot.length() && i < cherche.length() && mot.charAt(i) == cherche.charAt(i))
            i++;
        String resteMot = mot.substring(i);
        String resteCherche = cherche.substring(i);
        if (resteMot.length() == resteCherche.length()) {
            return resteMot.isEmpty() || resteMot.substring(1).equals(resteCherche.substring(1)) || inversion(resteMot,
                    resteCherche);
        }
        return resteMot.length() > resteCherche.length()
                ? resteMot.substring(1).equals(resteCherche)
                : resteCherche.substring(1).equals(resteMot);
    }

    private static boolean inversion(String a, String b) {
        return a.length() >= 2 && a.charAt(0) == b.charAt(1) && a.charAt(1) == b.charAt(0)
                && a.substring(2).equals(b.substring(2));
    }
}
