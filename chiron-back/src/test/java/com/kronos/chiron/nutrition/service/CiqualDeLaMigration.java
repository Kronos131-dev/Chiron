package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.SourceAliment;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.regex.Pattern;

public final class CiqualDeLaMigration {

    private static final String FICHIER = "/db/migration/V70__add_aliments_ciqual.sql";
    private static final Pattern LIGNE = Pattern
            .compile("\\('((?:[^']|'')+)','CIQUAL','(\\d+)','((?:[^']|'')+)',([\\d.]+),([\\d.]+),([\\d.]+),([\\d.]+)");
    private static final List<Aliment> ALIMENTS = lire();

    private CiqualDeLaMigration() {
    }

    public static List<Aliment> aliments() {
        return ALIMENTS;
    }

    public static Aliment nomme(String nom) {
        return ALIMENTS.stream().filter(a -> a.getNom().equals(nom)).findFirst().orElseThrow();
    }

    public static int numeroDe(String nom) {
        return ALIMENTS.indexOf(nomme(nom)) + 1;
    }

    private static List<Aliment> lire() {
        try (var flux = CiqualDeLaMigration.class.getResourceAsStream(FICHIER)) {
            return LIGNE.matcher(new String(flux.readAllBytes(), StandardCharsets.UTF_8)).results()
                    .map(m -> Aliment.builder().id(Long.valueOf(m.group(2))).nom(m.group(1).replace("''", "'"))
                            .source(SourceAliment.CIQUAL).codeExterne(m.group(2)).groupe(m.group(3))
                            .kcal(Double.parseDouble(m.group(4))).proteines(Double.parseDouble(m.group(5)))
                            .glucides(Double.parseDouble(m.group(6))).lipides(Double.parseDouble(m.group(7))).build())
                    .toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }
}
