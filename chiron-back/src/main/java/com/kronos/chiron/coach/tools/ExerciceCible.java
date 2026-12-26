package com.kronos.chiron.coach.tools;

import com.fasterxml.jackson.annotation.JsonProperty;
import dev.langchain4j.model.output.structured.Description;

public record ExerciceCible(
        @Description("Nom de l'exercice dans la bibliothèque, ou son identifiant « #456 »") String nom,
        @Description("Nombre de séries") Integer series,
        @Description("Répétitions visées par série") Integer reps,
        @Description("Charge visée en kg ; vide si elle est inconnue") @JsonProperty(required = false) Double poids,
        @Description("Repos entre les séries, en secondes") @JsonProperty(required = false) Integer repos,
        @Description("Consigne affichée pendant la séance") @JsonProperty(required = false) String consigne) {
}
