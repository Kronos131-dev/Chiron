package com.kronos.chiron.core.ia;

import java.util.Arrays;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

public final class SchemaJson {

    public static final Map<String, Object> TEXTE = Map.of("type", "string");
    public static final Map<String, Object> ENTIER = Map.of("type", "integer");
    public static final Map<String, Object> NOMBRE = Map.of("type", "number");
    public static final Map<String, Object> BOOLEEN = Map.of("type", "boolean");

    // WHY: le modèle remplit les champs dans l'ordre du schéma, et Map.of mélange cet ordre à chaque
    // démarrage : une valeur pouvait être demandée avant l'objet qu'elle décrit.
    private final Map<String, Object> champs = new LinkedHashMap<>();

    private SchemaJson() {
    }

    public static SchemaJson objet() {
        return new SchemaJson();
    }

    public static Map<String, Object> choix(List<String> valeurs) {
        return Map.of("type", "string", "enum", valeurs);
    }

    public static Map<String, Object> choix(Enum<?>[] valeurs) {
        return choix(Arrays.stream(valeurs).map(Enum::name).toList());
    }

    public static Map<String, Object> liste(Map<String, Object> element) {
        return Map.of("type", "array", "items", element);
    }

    public SchemaJson champ(String nom, Map<String, Object> type) {
        champs.put(nom, type);
        return this;
    }

    public Map<String, Object> construire() {
        return Map.of("type", "object", "additionalProperties", false, "properties", champs, "required",
                List.copyOf(champs.keySet()));
    }
}
