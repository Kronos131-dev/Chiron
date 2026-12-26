package com.kronos.chiron.coach.tools;

import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.motsUtiles;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

@Component
@RequiredArgsConstructor
class Bibliotheque {

    private static final int PROPOSITIONS = 5;
    private static final Pattern IDENTIFIANT = Pattern.compile("^\\s*#\\s?(\\d{1,9})\\b");

    private final ExerciceDefinitionService exercices;

    Optional<ExerciceDefinitionDto> trouver(String nom) {
        return identifiant(nom).map(exercices::getById)
                .or(() -> exercices.search(nom, null, null, null).stream().findFirst());
    }

    ExerciceDefinitionDto exiger(String nom) {
        return trouver(nom).orElseThrow(() -> notFound(
                "« " + nom + " » n'est pas dans la bibliothèque. " + propositions(nom)));
    }

    Choix choix() {
        return new Choix();
    }

    static Optional<Long> identifiant(String nom) {
        return IDENTIFIANT.matcher(nom).results().findFirst().map(trouve -> Long.valueOf(trouve.group(1)));
    }

    static String nom(ExerciceDefinitionDto fiche) {
        return fiche.nomFr() != null ? fiche.nomFr() : fiche.nomEn();
    }

    static String enUneLigne(ExerciceCatalogueDto fiche) {
        String noms = Stream.of(fiche.nomFr(), fiche.nomEn()).filter(Objects::nonNull).distinct()
                .collect(joining(" / "));
        String traits = Stream.of(fiche.musclePrincipal(), fiche.typeEquipement(), fiche.mouvement())
                .filter(Objects::nonNull).map(Ecrits::enClair).collect(joining(", "));
        return "#" + fiche.id() + " " + noms + (traits.isEmpty() ? "" : " — " + traits);
    }

    static boolean porteExactement(ExerciceDefinitionDto fiche, String nom) {
        if (identifiant(nom).filter(fiche.id()::equals).isPresent()) return true;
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

    class Choix {

        private final Map<String, ExerciceDefinitionDto> parDemande = new LinkedHashMap<>();

        ExerciceDefinitionDto exiger(String nom) {
            return parDemande.computeIfAbsent(nom, Bibliotheque.this::exiger);
        }

        Map<Long, String> noms() {
            return parDemande.values().stream()
                    .collect(toMap(ExerciceDefinitionDto::id, Bibliotheque::nom, (nom, memeNom) -> nom));
        }

        String rapprochements() {
            String approches = parDemande.entrySet().stream()
                    .filter(demande -> !porteExactement(demande.getValue(), demande.getKey()))
                    .map(demande -> "« " + demande.getKey().strip() + " » → " + nom(demande.getValue()))
                    .collect(joining(", "));
            return approches.isEmpty()
                    ? ""
                    : "\nCes noms n'existent pas tels quels, l'exercice le plus proche a été pris, dis-le : "
                            + approches
                            + ".";
        }
    }
}
