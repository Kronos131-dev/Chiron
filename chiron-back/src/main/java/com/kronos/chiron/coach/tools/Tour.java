package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Origine;

import java.util.UUID;

// WHY: LangChain4j transmet cet objet lui-même, hors des arguments que le modèle écrit. Un modèle ne
// peut donc pas désigner le compte de quelqu'un d'autre.
public record Tour(Long utilisateurId, Long conversationId, String cle, Origine origine, boolean seanceSurTelephone) {

    public static Tour duCoach(Long utilisateurId, Long conversationId, String cle, boolean seanceSurTelephone) {
        return new Tour(utilisateurId, conversationId, cle, Origine.COACH, seanceSurTelephone);
    }

    public static Tour deLAssistant(Long utilisateurId) {
        return new Tour(utilisateurId, null, "mcp-" + UUID.randomUUID(), Origine.ASSISTANT, false);
    }
}
