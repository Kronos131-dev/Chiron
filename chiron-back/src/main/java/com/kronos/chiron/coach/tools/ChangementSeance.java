package com.kronos.chiron.coach.tools;

import com.fasterxml.jackson.annotation.JsonProperty;
import dev.langchain4j.model.output.structured.Description;

public record ChangementSeance(
        @Description("AJOUTER_EXERCICE ; REMPLACER met un autre exercice à la même place ; RETIRER_EXERCICE ; AJOUTER_SERIES, faites ou à faire ; CORRIGER_SERIE change poids ou reps ; RETIRER_SERIE ; LIER enchaîne deux exercices en superset ; DELIER") Action action,
        @Description("Numéro de l'exercice lu dans lireSeanceEnCours. Un exercice ajouté dans ce même appel prend le numéro suivant ; retirer ne renumérote rien. Vide pour AJOUTER_EXERCICE") @JsonProperty(required = false) Integer position,
        @Description("Nom actuel de l'exercice à cette position, obligatoire s'il était déjà dans la séance") @JsonProperty(required = false) String nomActuel,
        @Description("Nom ou identifiant « #456 » du nouvel exercice, pour AJOUTER_EXERCICE ou REMPLACER") @JsonProperty(required = false) String exercice,
        @Description("Numéro de la série, pour CORRIGER_SERIE ou RETIRER_SERIE ; vide pour la dernière faite") @JsonProperty(required = false) Integer serie,
        @Description("Nombre de séries identiques à ajouter, 1 par défaut. Pour AJOUTER_EXERCICE ou REMPLACER, vide reprend les séries de la dernière fois") @JsonProperty(required = false) Integer nombre,
        @Description("Répétitions") @JsonProperty(required = false) Integer reps,
        @Description("Charge en kg, notée comme l'exercice l'indique ; 0 au poids du corps ; vide si elle ne change pas") @JsonProperty(required = false) Double poids,
        @Description("true si l'athlète vient de faire ces séries : elles remplissent d'abord celles à faire. false pour les prévoir") @JsonProperty(required = false) Boolean faite,
        @Description("Pour LIER, ou AJOUTER_EXERCICE en superset : numéro de l'autre exercice") @JsonProperty(required = false) Integer avec) {

    public enum Action {
        AJOUTER_EXERCICE, REMPLACER, RETIRER_EXERCICE, AJOUTER_SERIES, CORRIGER_SERIE, RETIRER_SERIE, LIER, DELIER
    }
}
