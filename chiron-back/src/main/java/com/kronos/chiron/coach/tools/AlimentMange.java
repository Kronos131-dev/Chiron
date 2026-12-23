package com.kronos.chiron.coach.tools;

import com.fasterxml.jackson.annotation.JsonProperty;
import dev.langchain4j.model.output.structured.Description;

public record AlimentMange(@Description("Nom français simple de l'aliment brut : Riz blanc, Poulet filet") String nom,
        @Description("Masse en grammes : crue ou sèche pour un aliment de la base, telle que servie si tu fournis les valeurs") Double grammes,
        @Description("Identifiant rendu par chercherAliments, s'il est connu") @JsonProperty(required = false) Long alimentId,
        @Description("Énergie de la portion en kcal, pour un plat préparé ou transformé") @JsonProperty(required = false) Double kcal,
        @Description("Protéines de la portion en g") @JsonProperty(required = false) Double proteines,
        @Description("Glucides de la portion en g") @JsonProperty(required = false) Double glucides,
        @Description("Lipides de la portion en g") @JsonProperty(required = false) Double lipides,
        @Description("Fibres de la portion en g") @JsonProperty(required = false) Double fibres) {

    boolean porteSesValeurs() {
        return kcal != null && proteines != null && glucides != null && lipides != null;
    }
}
