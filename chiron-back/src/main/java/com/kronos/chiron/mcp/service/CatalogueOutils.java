package com.kronos.chiron.mcp.service;

import com.kronos.chiron.coach.tools.AdaptiveTools;
import com.kronos.chiron.coach.tools.AnalyseDieteTools;
import com.kronos.chiron.coach.tools.MemoryTools;
import com.kronos.chiron.coach.tools.MouvementTools;
import com.kronos.chiron.coach.tools.NatureOutil;
import com.kronos.chiron.coach.tools.NutritionTools;
import com.kronos.chiron.coach.tools.ProgrammeTools;
import com.kronos.chiron.coach.tools.RecoveryTools;
import com.kronos.chiron.coach.tools.RepasTools;
import com.kronos.chiron.coach.tools.ToolUserResolver;
import com.kronos.chiron.coach.tools.WorkoutTools;
import com.kronos.chiron.sante.tools.SanteTools;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolExecutionRequest;
import dev.langchain4j.agent.tool.ToolSpecification;
import dev.langchain4j.agent.tool.ToolSpecifications;
import dev.langchain4j.exception.ToolExecutionException;
import dev.langchain4j.internal.JsonSchemaElementUtils;
import dev.langchain4j.invocation.InvocationContext;
import dev.langchain4j.service.tool.DefaultToolExecutor;
import dev.langchain4j.service.tool.ToolExecutionResult;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;
import java.lang.reflect.Method;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;

@Component
public class CatalogueOutils {

    private static final Logger log = LoggerFactory.getLogger(CatalogueOutils.class);
    private static final Set<String> RESERVES_AU_COACH = Set.of("createProgramModel", "searchAllProfiles",
            "getProfilSportif", "getProgrammeDetails");

    private final Map<String, Outil> outils = new LinkedHashMap<>();

    public CatalogueOutils(WorkoutTools seances, ProgrammeTools programmes, MouvementTools mouvements,
            AdaptiveTools progression, RecoveryTools recuperation, NutritionTools nutrition, RepasTools repas,
            AnalyseDieteTools corps, SanteTools sante, MemoryTools memoire) {
        for (Object source : List.of(seances, programmes, mouvements, progression, recuperation, nutrition, repas,
                corps, sante, memoire)) {
            for (Method methode : source.getClass().getDeclaredMethods()) {
                if (!methode.isAnnotationPresent(Tool.class) || RESERVES_AU_COACH.contains(methode.getName())) {
                    continue;
                }
                ToolSpecification specification = ToolSpecifications.toolSpecificationFrom(methode);
                outils.put(specification.name(), new Outil(specification, executeur(source, methode)));
            }
        }
    }

    // WHY: par défaut LangChain4j transforme l'exception d'un outil en réponse ordinaire, texte brut
    // compris. L'assistant croirait alors l'écriture faite.
    private static DefaultToolExecutor executeur(Object source, Method methode) {
        return DefaultToolExecutor.builder().object(source).originalMethod(methode).methodToInvoke(methode)
                .propagateToolExecutionExceptions(true).build();
    }

    public List<Map<String, Object>> decrire() {
        return outils.values().stream().map(Outil::decrire).toList();
    }

    public boolean connait(String nom) {
        return nom != null && outils.containsKey(nom);
    }

    public Reponse appeler(String nom, String arguments, Long utilisateurId) {
        ToolExecutionRequest demande = ToolExecutionRequest.builder().id(nom).name(nom).arguments(arguments).build();
        InvocationContext contexte = InvocationContext.builder()
                .chatMemoryId(ToolUserResolver.pourLeCompte(utilisateurId)).build();
        try {
            ToolExecutionResult resultat = outils.get(nom).executeur().executeWithContext(demande, contexte);
            log.info("Outil MCP {} exécuté", nom);
            return new Reponse(resultat.resultText() == null ? "" : resultat.resultText(), false);
        } catch (ToolExecutionException e) {
            return echec(nom, e.getCause());
        } catch (RuntimeException e) {
            return echec(nom, e);
        }
    }

    // WHY: le détail d'une erreur voulue (ErrorFactory) aide l'assistant à se corriger. Celui d'une
    // exception imprévue peut citer une requête SQL ou une donnée interne : il reste dans nos journaux.
    private static Reponse echec(String nom, Throwable cause) {
        log.warn("Outil MCP {} en échec", nom, cause);
        String detail = cause instanceof ErrorResponseException voulue ? voulue.getBody().getDetail() : null;
        return new Reponse("L'outil " + nom + " a échoué. "
                + (detail == null ? "Vérifie les paramètres avant de réessayer." : detail), true);
    }

    public record Reponse(String texte, boolean erreur) {
    }

    private record Outil(ToolSpecification specification, DefaultToolExecutor executeur) {

        Map<String, Object> decrire() {
            Map<String, Object> schema = specification.parameters() == null
                    ? Map.of("type", "object", "properties", Map.of())
                    : JsonSchemaElementUtils.toMap(specification.parameters());
            return Map.of("name", specification.name(), "description", specification.description(),
                    "inputSchema", schema,
                    "annotations", Map.of("readOnlyHint", NatureOutil.lit(specification.name()), "openWorldHint", false,
                            "destructiveHint", NatureOutil.detruit(specification.name())));
        }
    }
}
