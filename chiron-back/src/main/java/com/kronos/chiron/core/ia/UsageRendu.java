package com.kronos.chiron.core.ia;

import com.kronos.chiron.core.ia.model.AppelIa;
import tools.jackson.databind.JsonNode;

import java.math.BigDecimal;

public record UsageRendu(int entree, int cache, int sortie, BigDecimal coutUsd) {

    // WHY: « cost » est le prix réellement facturé par OpenRouter, en dollars. Les autres fournisseurs ne
    // le donnent pas ; l'appel compte alors pour zéro plutôt que pour un prix deviné.
    public static UsageRendu lire(JsonNode usage) {
        return new UsageRendu(usage.path("prompt_tokens").asInt(0),
                usage.at("/prompt_tokens_details/cached_tokens").asInt(0), usage.path("completion_tokens").asInt(0),
                BigDecimal.valueOf(usage.path("cost").asDouble(0)));
    }

    public void reporterSur(AppelIa appel) {
        appel.setJetonsEntree(appel.getJetonsEntree() + entree);
        appel.setJetonsCache(appel.getJetonsCache() + cache);
        appel.setJetonsSortie(appel.getJetonsSortie() + sortie);
        appel.setCoutUsd(appel.getCoutUsd().add(coutUsd));
    }
}
