package com.kronos.chiron.mcp.service;

import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.CatalogueOutils.Outil;
import dev.langchain4j.internal.JsonSchemaElementUtils;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class DescriptionOutil {

    private static final Map<String, Object> SANS_PARAMETRE = Map.of("type", "object", "additionalProperties", false);

    private static final Map<String, Object> ECRITURE = Map.of("type", "object", "properties", Map.of(
            "ecrit", Map.of("type", "boolean", "description", "false si rien de nouveau n'a été écrit"),
            "action", Map.of("type", "integer", "description", "Numéro à donner à annulerAction"),
            "titre", Map.of("type", "string"),
            "lignes", Map.of("type", "array", "items", Map.of("type", "string")),
            "annulable", Map.of("type", "boolean")), "required", List.of("ecrit"));

    private DescriptionOutil() {
    }

    public static Map<String, Object> de(Outil outil) {
        Map<String, Object> description = new LinkedHashMap<>();
        description.put("name", outil.nom());
        description.put("title", outil.titre());
        description.put("description", outil.specification().description());
        description.put("inputSchema", outil.specification().parameters() == null
                ? SANS_PARAMETRE
                : JsonSchemaElementUtils.toMap(outil.specification().parameters()));
        if (outil.nature().ecrit()) description.put("outputSchema", ECRITURE);
        description.put("annotations", Map.of("title", outil.titre(), "readOnlyHint", !outil.nature().ecrit(),
                "destructiveHint", outil.nature() == Nature.DESTRUCTION, "idempotentHint", outil.rejouable(),
                "openWorldHint", false));
        return description;
    }
}
