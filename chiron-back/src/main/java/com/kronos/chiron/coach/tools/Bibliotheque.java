package com.kronos.chiron.coach.tools;

import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.Optional;
import java.util.stream.Stream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.motsUtiles;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;
import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class Bibliotheque {

    private static final int PROPOSITIONS = 5;

    private final ExerciceDefinitionService exercices;

    Optional<ExerciceDefinitionDto> trouver(String nom) {
        return exercices.search(nom, null, null, null).stream().findFirst();
    }

    ExerciceDefinitionDto exiger(String nom) {
        return trouver(nom).orElseThrow(() -> notFound(
                "« " + nom + " » n'est pas dans la bibliothèque. " + propositions(nom)));
    }

    static String nom(ExerciceDefinitionDto fiche) {
        return fiche.nomFr() != null ? fiche.nomFr() : fiche.nomEn();
    }

    static boolean porteExactement(ExerciceDefinitionDto fiche, String nom) {
        List<String> cherches = motsUtiles(normaliser(nom));
        return Stream.concat(Stream.of(fiche.nomFr(), fiche.nomEn()), fiche.alias().stream())
                .filter(Objects::nonNull)
                .anyMatch(connu -> motsUtiles(normaliser(connu)).equals(cherches));
    }

    private String propositions(String nom) {
        String proches = motsUtiles(normaliser(nom)).stream()
                .sorted(Comparator.comparingInt(String::length).reversed())
                .map(mot -> exercices.search(mot, null, null, null))
                .filter(trouves -> !trouves.isEmpty())
                .findFirst()
                .map(trouves -> trouves.stream().limit(PROPOSITIONS).map(Bibliotheque::nom).collect(joining(", ")))
                .orElse("");
        return proches.isEmpty() ? "Cherche-le avec chercherExercices." : "Noms proches : " + proches + ".";
    }
}
