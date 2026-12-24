package com.kronos.chiron.coach.tools;

import com.fasterxml.jackson.annotation.JsonProperty;
import dev.langchain4j.model.output.structured.Description;

public record SerieFaite(@Description("Répétitions réalisées") Integer reps,
        @Description("Charge en kg, 0 au poids du corps") Double poids,
        @Description("Remarque sur la série") @JsonProperty(required = false) String commentaire) {
}
