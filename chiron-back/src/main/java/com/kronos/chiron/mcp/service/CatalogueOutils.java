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
import com.kronos.chiron.noctua.tools.SanteTools;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolExecutionRequest;
import dev.langchain4j.agent.tool.ToolSpecification;
import dev.langchain4j.agent.tool.ToolSpecifications;
import dev.langchain4j.internal.JsonSchemaElementUtils;
import dev.langchain4j.service.tool.DefaultToolExecutor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.stereotype.Component;
import java.lang.reflect.Method;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;

@Component
public class CatalogueOutils {

    private static final Logger log = LoggerFactory.getLogger(CatalogueOutils.class);
    private static final Pattern LECTURE = Pattern
            .compile("^(get|chercher|rechercher|analyser|proposer|recommander).*");
    private static final Set<String> DESTRUCTEURS = Set.of("supprimerConsommations", "oublierNote",
            "retirerExerciceDuProgramme", "modifierExerciceDuProgramme", "modifySet");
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
                outils.put(specification.name(),
                        new Outil(specification, new DefaultToolExecutor(source, methode)));
            }
        }
    }

    public List<Map<String, Object>> decrire() {
        return outils.values().stream().map(Outil::decrire).toList();
    }

    public boolean connait(String nom) {
        return nom != null && outils.containsKey(nom);
    }

    public Reponse appeler(String nom, String arguments, Long utilisateurId) {
        ToolExecutionRequest demande = ToolExecutionRequest.builder().id(nom).name(nom).arguments(arguments).build();
        try {
            String texte = outils.get(nom).executeur().execute(demande, ToolUserResolver.pourLeCompte(utilisateurId));
            log.info("Outil MCP {} exécuté", nom);
            return new Reponse(texte == null ? "" : texte, false);
        } catch (RuntimeException e) {
            log.warn("Outil MCP {} en échec : {}", nom, e.getClass().getSimpleName());
            return new Reponse("L'outil " + nom + " a échoué. Vérifie les paramètres avant de réessayer.", true);
        }
    }

    public record Reponse(String texte, boolean erreur) {
    }

    private record Outil(ToolSpecification specification, DefaultToolExecutor executeur) {

        Map<String, Object> decrire() {
            boolean lecture = LECTURE.matcher(specification.name()).matches();
            Map<String, Object> schema = specification.parameters() == null
                    ? Map.of("type", "object", "properties", Map.of())
                    : JsonSchemaElementUtils.toMap(specification.parameters());
            return Map.of("name", specification.name(), "description", specification.description(),
                    "inputSchema", schema,
                    "annotations", Map.of("readOnlyHint", lecture, "openWorldHint", false,
                            "destructiveHint", DESTRUCTEURS.contains(specification.name())));
        }
    }
}
