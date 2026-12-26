package com.kronos.chiron.exportation.service;

import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.service.Soulevement;

import java.util.Collection;
import java.util.HashMap;
import java.util.Map;
import java.util.Set;
import java.util.TreeSet;
import java.util.function.Function;
import java.util.stream.Stream;

// WHY: une machine faite dans deux salles donnerait une courbe en dents de scie, qui ne dit rien de l'athlète.
// Chaque salle a alors sa ligne. Tant qu'il n'y en a qu'une, l'export garde la forme qu'il a toujours eue.
record ExercicesParSalle(Map<String, Set<Long>> salles, Map<Long, String> noms) {

    static ExercicesParSalle parmi(Collection<Seance> faites, Map<Long, String> noms,
            Function<Exercice, String> cle) {
        Map<String, Set<Long>> salles = new HashMap<>();
        faites.stream().filter(seance -> seance.getSalleId() != null && noms.containsKey(seance.getSalleId()))
                .forEach(seance -> seance.getExercices().stream().filter(Soulevement::changeSelonLaSalle)
                        .forEach(exercice -> salles.computeIfAbsent(cle.apply(exercice), k -> new TreeSet<>())
                                .add(seance.getSalleId())));
        salles.values().removeIf(lieux -> lieux.size() < 2);
        return new ExercicesParSalle(salles, noms);
    }

    String cle(String cle, Long salleId) {
        return separe(cle, salleId) ? cle + "@" + salleId : cle;
    }

    String nom(String cle, String nom, Long salleId) {
        return separe(cle, salleId) ? nom + ", " + noms.get(salleId) : nom;
    }

    Stream<String> cles(String cle) {
        return Stream.concat(salles.getOrDefault(cle, Set.of()).stream().map(salleId -> cle(cle, salleId)),
                Stream.of(cle));
    }

    private boolean separe(String cle, Long salleId) {
        return salleId != null && salles.getOrDefault(cle, Set.of()).contains(salleId);
    }
}
