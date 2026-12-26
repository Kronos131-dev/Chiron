package com.kronos.chiron.coach.tools;

import com.fasterxml.jackson.annotation.JsonProperty;
import dev.langchain4j.model.output.structured.Description;

public record MachineDeSalle(@Description("Nom de l'exercice, ou son identifiant « #456 »") String exercice,
        @Description("Ce qui aide à retrouver ou régler la machine : marque, siège 4, deuxième rangée") @JsonProperty(required = false) String repere) {
}
