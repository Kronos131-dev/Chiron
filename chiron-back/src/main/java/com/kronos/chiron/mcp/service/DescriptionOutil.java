package com.kronos.chiron.mcp.service;

import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.CatalogueOutils.Outil;
import dev.langchain4j.internal.JsonSchemaElementUtils;

import java.util.LinkedHashMap;
import java.util.Map;

public final class DescriptionOutil {

    private static final Map<String, Object> SANS_PARAMETRE = Map.of("type", "object", "additionalProperties", false);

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
        description.put("annotations", Map.of("title", outil.titre(), "readOnlyHint", !outil.nature().ecrit(),
                "destructiveHint", outil.nature() == Nature.DESTRUCTION, "idempotentHint", !outil.nature().ecrit(),
                "openWorldHint", false));
        return description;
    }
}
