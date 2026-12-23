package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.persistence.ConversationRepository;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

@Component
@RequiredArgsConstructor
public class ToolUserResolver {

    private static final String COMPTE = "compte:";

    private final UtilisateurRepository utilisateurRepository;
    private final ConversationRepository conversationRepository;

    // WHY: LangChain4j fournit cet identifiant lui-même, hors des arguments que le modèle écrit. Un
    // modèle ne peut donc pas désigner le compte de quelqu'un d'autre.
    public static String pourLeCompte(Long utilisateurId) {
        return COMPTE + utilisateurId;
    }

    public Utilisateur load(String memoryId) {
        return utilisateurRepository.findById(ownerId(memoryId))
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
    }

    public Long loadId(String memoryId) {
        return ownerId(memoryId);
    }

    private Long ownerId(String memoryId) {
        if (memoryId.startsWith(COMPTE)) return parseId(memoryId.substring(COMPTE.length()));
        return conversationRepository.findOwnerId(parseId(memoryId))
                .orElseThrow(() -> notFound("Conversation introuvable : " + memoryId));
    }

    private long parseId(String memoryId) {
        try {
            return Long.parseLong(memoryId);
        } catch (NumberFormatException e) {
            throw badRequest("Identifiant de conversation invalide : " + memoryId, e);
        }
    }
}
