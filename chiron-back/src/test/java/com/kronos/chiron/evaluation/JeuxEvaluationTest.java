package com.kronos.chiron.evaluation;

import com.kronos.chiron.coach.tools.Acces;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.Outillage;
import com.kronos.chiron.evaluation.JeuxEvaluation.CasCoach;
import com.kronos.chiron.evaluation.JeuxEvaluation.CasRepas;
import com.kronos.chiron.evaluation.JeuxEvaluation.CasSeance;
import com.kronos.chiron.evaluation.JeuxEvaluation.JeuSeance;
import org.junit.jupiter.api.Test;
import org.springframework.context.annotation.ClassPathScanningCandidateComponentProvider;
import org.springframework.core.type.filter.AssignableTypeFilter;
import org.springframework.util.ClassUtils;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.function.Function;
import java.util.regex.Pattern;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatCode;

/**
 * Les jeux se lisent sans modèle : un outil renommé ou un motif cassé se voit ici, pas pendant une
 * évaluation payante.
 */
class JeuxEvaluationTest {

    private static final int CAS_AU_MOINS = 60;

    @Test
    void coach_everyCase_namesToolsTheCoachReallyHas() {
        List<CasCoach> cas = JeuxEvaluation.coach();
        Map<String, Nature> outils = outilsDuCoach();

        assertThat(cas).hasSizeGreaterThanOrEqualTo(CAS_AU_MOINS);
        assertThat(cas).allSatisfy(c -> {
            assertThat(outils.keySet()).containsAll(c.outils()).containsAll(c.unParmi()).containsAll(c.ecritures())
                    .containsAll(c.avant().stream().map(JeuxEvaluation.Preparation::outil).toList());
            assertThat(c.ecritures()).allMatch(outil -> outils.get(outil) != Nature.LECTURE);
        });
        lesMotifsSeCompilent(cas.stream()
                .flatMap(
                        c -> Stream.concat(c.carte().stream(), Stream.of(c.dit(), c.tait()).filter(Objects::nonNull))));
    }

    @Test
    void coach_everyWritingTool_isAskedForAtLeastOnce() {
        List<String> demandes = JeuxEvaluation.coach().stream()
                .flatMap(c -> Stream.concat(c.outils().stream(), c.ecritures().stream())).toList();

        assertThat(demandes).containsAll(outilsDuCoach().entrySet().stream()
                .filter(outil -> outil.getValue() != Nature.LECTURE).map(Map.Entry::getKey).toList());
    }

    @Test
    void seance_everyCase_pointsAtTheDisplayedSession() {
        JeuSeance jeu = JeuxEvaluation.seance();

        assertThat(jeu.cas()).hasSizeGreaterThanOrEqualTo(CAS_AU_MOINS);
        assertThat(jeu.cas()).allSatisfy(c -> {
            assertThat(jeu.seances()).containsKey(c.seance());
            int ajoutes = (int) c.actions().stream().filter(a -> a.nom() != null).count();
            int connus = jeu.seances().get(c.seance()).exercices().size() + ajoutes;
            assertThat(c.actions()).allMatch(a -> a.cible() == null || a.cible() <= connus);
            assertThat(c.actions()).allMatch(a -> a.avec() == null || a.avec() <= connus);
            assertThat(c.question() && !c.actions().isEmpty()).isFalse();
        });
        lesMotifsSeCompilent(jeu.cas().stream().flatMap(c -> c.actions().stream())
                .map(JeuxEvaluation.ActionAttendue::nom).filter(Objects::nonNull));
        sansDoublon(jeu.cas(), CasSeance::phrase);
    }

    @Test
    void repas_everyCase_expectsCaloriesOrAnEmptyPlate() {
        List<CasRepas> cas = JeuxEvaluation.repas();

        assertThat(cas).hasSizeGreaterThanOrEqualTo(CAS_AU_MOINS);
        assertThat(cas).allMatch(c -> c.vide() ? c.kcal() == 0 && c.aliments().isEmpty() : c.kcal() > 0);
        lesMotifsSeCompilent(cas.stream().flatMap(c -> c.aliments().stream()));
        sansDoublon(cas, CasRepas::texte);
    }

    private static <T> void sansDoublon(List<T> cas, Function<T, String> phrase) {
        assertThat(cas.stream().map(phrase)).doesNotHaveDuplicates();
    }

    private static void lesMotifsSeCompilent(Stream<String> motifs) {
        assertThat(motifs).allSatisfy(
                motif -> assertThatCode(() -> Pattern.compile(motif)).as(motif).doesNotThrowAnyException());
    }

    private static Map<String, Nature> outilsDuCoach() {
        ClassPathScanningCandidateComponentProvider recherche = new ClassPathScanningCandidateComponentProvider(false);
        recherche.addIncludeFilter(new AssignableTypeFilter(Outillage.class));
        return recherche.findCandidateComponents("com.kronos.chiron").stream()
                .map(trouve -> ClassUtils.resolveClassName(trouve.getBeanClassName(), null))
                .filter(classe -> classe.getName().startsWith(Outillage.class.getPackageName() + ".")
                        && classe.getSimpleName().endsWith("Tools"))
                .flatMap(classe -> Arrays.stream(classe.getDeclaredMethods()))
                .filter(methode -> methode.isAnnotationPresent(Acces.class))
                .filter(methode -> List.of(methode.getAnnotation(Acces.class).pour()).contains(Origine.COACH))
                .collect(Collectors.toMap(java.lang.reflect.Method::getName,
                        methode -> methode.getAnnotation(Acces.class).value()));
    }
}
