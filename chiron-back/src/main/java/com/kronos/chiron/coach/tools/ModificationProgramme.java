package com.kronos.chiron.coach.tools;

import com.fasterxml.jackson.annotation.JsonProperty;
import dev.langchain4j.model.output.structured.Description;

import java.util.List;

public record ModificationProgramme(
        @Description("REGLER change séries, repos ou consigne ; REMPLACER met un autre exercice à la même place ; AJOUTER ; RETIRER") Action action,
        @Description("Position lue dans lireProgrammes, à partir de 1, avant toute modification. Pour AJOUTER : la place voulue, vide pour la fin") @JsonProperty(required = false) Integer position,
        @Description("Nom actuel de l'exercice à cette position ; obligatoire sauf pour AJOUTER") @JsonProperty(required = false) String nomActuel,
        @Description("Nom ou identifiant « #456 » du nouvel exercice, pour REMPLACER ou AJOUTER") @JsonProperty(required = false) String exercice,
        @Description("Liste complète des séries visées") @JsonProperty(required = false) List<SerieCible> series,
        @Description("Repos entre les séries, en secondes") @JsonProperty(required = false) Integer repos,
        @Description("Consigne affichée pendant la séance") @JsonProperty(required = false) String consigne,
        @Description("true si l'exercice se fait un côté à la fois") @JsonProperty(required = false) Boolean unCoteALaFois) {

    public enum Action {
        REGLER, REMPLACER, AJOUTER, RETIRER
    }
}
