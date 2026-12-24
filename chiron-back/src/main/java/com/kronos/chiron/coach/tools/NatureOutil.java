package com.kronos.chiron.coach.tools;

import java.util.Set;
import java.util.regex.Pattern;

public final class NatureOutil {

    private static final Pattern LECTURE = Pattern
            .compile("^(get|chercher|rechercher|analyser|proposer|recommander|expliquer|search).*");
    private static final Set<String> DESTRUCTEURS = Set.of("supprimerConsommations", "oublierNote",
            "retirerExerciceDuProgramme", "modifierExerciceDuProgramme", "modifySet");

    private NatureOutil() {
    }

    public static boolean lit(String nom) {
        return LECTURE.matcher(nom).matches();
    }

    public static boolean detruit(String nom) {
        return DESTRUCTEURS.contains(nom);
    }
}
