package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.MomentRepas;

import java.time.LocalDate;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.regex.Pattern;

import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

public final class QuandMange {

    private static final Map<MomentRepas, Pattern> MOMENTS = Map.of(
            MomentRepas.PETIT_DEJEUNER,
            Pattern.compile("\\b(petit dej|petit dejeuner|ce matin|hier matin|breakfast|this morning)\\b"),
            MomentRepas.DEJEUNER, Pattern.compile("(?<!petit )\\bdejeuner\\b|\\b(ce|a|hier) midi\\b|\\blunch\\b"),
            MomentRepas.COLLATION, Pattern.compile("\\b(gouter|collation|en cas|cet apres midi|snack)\\b"),
            MomentRepas.DINER, Pattern.compile("\\b(diner|souper|ce soir|hier soir|dinner|tonight|last night)\\b"));
    private static final Pattern AVANT_HIER = Pattern.compile("\\bavant hier\\b");
    private static final Pattern HIER = Pattern.compile("(?<!comme )(?<!qu )\\bhier\\b|\\b(yesterday|last night)\\b");

    private QuandMange() {
    }

    public static Optional<MomentRepas> moment(String texte) {
        String dit = normaliser(texte);
        List<MomentRepas> cites = MOMENTS.entrySet().stream().filter(m -> m.getValue().matcher(dit).find())
                .map(Map.Entry::getKey).toList();
        return cites.size() == 1 ? Optional.of(cites.getFirst()) : Optional.empty();
    }

    // WHY: la feuille s'ouvre sur un jour du journal. « Hier soir » n'a de sens que depuis aujourd'hui : dit
    // en regardant un jour passé, on ne sait pas s'il part de ce jour-là ou du présent.
    public static LocalDate jour(String texte, LocalDate affiche, LocalDate aujourdhui) {
        if (!affiche.equals(aujourdhui)) return affiche;
        String dit = normaliser(texte);
        if (AVANT_HIER.matcher(dit).find()) return affiche.minusDays(2);
        return HIER.matcher(dit).find() ? affiche.minusDays(1) : affiche;
    }
}
