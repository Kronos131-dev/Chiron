package com.kronos.chiron.mcp.service;

import com.kronos.chiron.coach.tools.AdaptiveTools;
import com.kronos.chiron.coach.tools.AnalyseDieteTools;
import com.kronos.chiron.coach.tools.MemoryTools;
import com.kronos.chiron.coach.tools.MouvementTools;
import com.kronos.chiron.coach.tools.NutritionTools;
import com.kronos.chiron.coach.tools.ProgrammeTools;
import com.kronos.chiron.coach.tools.RecoveryTools;
import com.kronos.chiron.coach.tools.RepasTools;
import com.kronos.chiron.coach.tools.ToolUserResolver;
import com.kronos.chiron.coach.tools.WorkoutTools;
import com.kronos.chiron.core.exceptions.ErrorFactory;
import com.kronos.chiron.sante.persistence.SanteActiviteRepository;
import com.kronos.chiron.sante.persistence.SanteJourRepository;
import com.kronos.chiron.sante.persistence.SanteSommeilRepository;
import com.kronos.chiron.sante.persistence.SanteSyncStateRepository;
import com.kronos.chiron.sante.service.SanteQueryService;
import com.kronos.chiron.sante.tools.SanteTools;
import com.kronos.chiron.seance.service.SeanceResumeService;
import org.junit.jupiter.api.Test;
import org.mockito.Answers;
import org.springframework.util.ReflectionUtils;

import java.lang.reflect.Constructor;
import java.lang.reflect.Modifier;
import java.time.Clock;
import java.util.Arrays;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.when;

class CatalogueOutilsTest {

    private final ToolUserResolver comptes = mock(ToolUserResolver.class);
    private final SanteTools sante = new SanteTools(mock(SanteQueryService.class), mock(SanteJourRepository.class),
            mock(SanteSommeilRepository.class), mock(SanteActiviteRepository.class),
            mock(SanteSyncStateRepository.class), mock(SeanceResumeService.class), comptes, Clock.systemUTC());
    private final CatalogueOutils catalogue = new CatalogueOutils(vide(WorkoutTools.class), vide(ProgrammeTools.class),
            vide(MouvementTools.class), vide(AdaptiveTools.class), vide(RecoveryTools.class),
            vide(NutritionTools.class), vide(RepasTools.class), vide(AnalyseDieteTools.class), sante,
            vide(MemoryTools.class));

    // WHY: LangChain4j rend l'exception d'un outil comme un texte ordinaire. L'assistant lisait donc un
    // échec avec isError=false, et l'annonçait comme une réussite.
    @Test
    void appeler_unexpectedFailure_isAnErrorWithoutInternalDetails() {
        when(comptes.load("compte:7")).thenThrow(new IllegalStateException("select * from utilisateurs"));

        CatalogueOutils.Reponse reponse = catalogue.appeler("getEtatSync", "{}", 7L);

        assertThat(reponse.erreur()).isTrue();
        assertThat(reponse.texte()).contains("getEtatSync").doesNotContain("select");
    }

    @Test
    void appeler_businessRefusal_explainsItself() {
        when(comptes.load("compte:7")).thenThrow(ErrorFactory.notFound("Compte introuvable"));

        CatalogueOutils.Reponse reponse = catalogue.appeler("getEtatSync", "{}", 7L);

        assertThat(reponse.erreur()).isTrue();
        assertThat(reponse.texte()).contains("Compte introuvable");
    }

    @Test
    void appeler_unreadableArguments_isAnError() {
        assertThat(catalogue.appeler("getActivite", "{\"id\":\"pas un nombre\"}", 7L).erreur()).isTrue();
    }

    @Test
    void appeler_successfulTool_returnsItsText() {
        CatalogueOutils.Reponse reponse = catalogue.appeler("getActivite", "{}", 7L);

        assertThat(reponse.erreur()).isFalse();
        assertThat(reponse.texte()).isEqualTo("Identifiant d'activité manquant.");
    }

    @Test
    void decrire_everyTool_saysWhetherItReadsOrWrites() {
        assertThat(catalogue.decrire()).isNotEmpty()
                .allSatisfy(outil -> assertThat(outil.get("annotations").toString()).contains("readOnlyHint"));
    }

    // WHY: le catalogue lit les méthodes de la classe réelle ; un mock Mockito n'en porte pas les
    // annotations. On construit donc l'outil sans ses dépendances, qui ne servent pas à le décrire.
    private static <T> T vide(Class<T> type) {
        Constructor<?> constructeur = type.getDeclaredConstructors()[0];
        ReflectionUtils.makeAccessible(constructeur);
        Object[] dependances = Arrays.stream(constructeur.getParameterTypes())
                .map(p -> p.isPrimitive() || Modifier.isFinal(p.getModifiers())
                        ? null
                        : mock(p, Answers.RETURNS_DEFAULTS))
                .toArray();
        try {
            return type.cast(constructeur.newInstance(dependances));
        } catch (ReflectiveOperationException e) {
            throw new IllegalStateException(e);
        }
    }
}
