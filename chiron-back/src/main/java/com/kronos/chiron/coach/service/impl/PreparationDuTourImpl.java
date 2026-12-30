package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.agent.Consigne;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.model.ConversationMessage;
import com.kronos.chiron.coach.model.MessageRole;
import com.kronos.chiron.coach.persistence.ConversationMessageRepository;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.service.ContexteAthleteService;
import com.kronos.chiron.coach.service.PreparationDuTour;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.SystemMessage;
import dev.langchain4j.data.message.UserMessage;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.ArrayList;
import java.util.Collection;
import java.util.List;
import java.util.Objects;

import static java.util.stream.Collectors.joining;

@Service
@RequiredArgsConstructor
public class PreparationDuTourImpl implements PreparationDuTour {

    static final int FENETRE_MAX = 60;

    private static final int SEANCE_LONGUEUR_MAX = 4000;
    private static final int ACTIONS_RAPPELEES = 8;

    private final ConversationMessageRepository messages;
    private final ActionCoachService actions;
    private final ContexteAthleteService contexte;

    // WHY: le contexte change à chaque message. Collé à la fin, il laisse la consigne et l'historique
    // identiques d'un tour à l'autre, donc en cache chez le fournisseur.
    @Transactional(readOnly = true)
    @Override
    public List<ChatMessage> messages(Conversation conversation, Long utilisateurId, ChatRequest demande) {
        List<ConversationMessage> passes = derniers(conversation);
        List<ChatMessage> tour = new ArrayList<>(passes.size() + 2);
        tour.add(SystemMessage.from(Consigne.COACH));
        passes.forEach(m -> tour.add(m.getRole() == MessageRole.USER
                ? UserMessage.from(m.getContent())
                : AiMessage.from(m.getContent())));
        tour.add(UserMessage.from("<contexte>\n" + contexte(conversation, utilisateurId, passes, demande)
                + "\n</contexte>\n\n" + demande.message().strip()));
        return tour;
    }

    private List<ConversationMessage> derniers(Conversation conversation) {
        List<ConversationMessage> suite = messages.findByConversationIdAndIdGreaterThanOrderByIdAsc(
                conversation.getId(), conversation.getResumeJusqua());
        return suite.size() <= FENETRE_MAX ? suite : suite.subList(suite.size() - FENETRE_MAX, suite.size());
    }

    private String contexte(Conversation conversation, Long utilisateurId, List<ConversationMessage> passes,
            ChatRequest demande) {
        List<String> parties = new ArrayList<>();
        parties.add("en".equalsIgnoreCase(demande.language())
                ? "Langue de réponse : anglais, quelle que soit la langue des données."
                : "Langue de réponse : français.");
        parties.add(contexte.decrire(utilisateurId));
        if (conversation.getResume() != null) {
            parties.add("Début de cette conversation, résumé : " + conversation.getResume());
        }
        String faites = actionsRecentes(utilisateurId, passes);
        if (!faites.isEmpty()) parties.add("Écrit dans le carnet pendant cette conversation :\n" + faites);
        if (demande.seance() != null) {
            parties.add("Séance ouverte dans l'application, à modifier avec modifierSeanceEnCours : "
                    + abrege(demande.seance())
                    + "\nTa réponse est lue à voix haute : une ou deux phrases, sans mise en forme.");
        }
        return String.join("\n", parties);
    }

    // WHY: l'historique ne garde que les textes. Sans ce rappel, le modèle ignorerait ce qu'il a
    // réellement écrit et ce que l'athlète a annulé depuis.
    private String actionsRecentes(Long utilisateurId, List<ConversationMessage> passes) {
        List<String> tours = passes.stream().map(ConversationMessage::getCle).filter(Objects::nonNull).toList();
        List<ActionDto> toutes = actions.parTour(utilisateurId, tours).values().stream().flatMap(Collection::stream)
                .sorted((a, b) -> Long.compare(a.id(), b.id())).toList();
        return toutes.stream().skip(Math.max(0, toutes.size() - ACTIONS_RAPPELEES))
                .map(a -> "- #" + a.id() + " " + a.titre() + (a.lignes().isEmpty()
                        ? ""
                        : " : " + a.lignes().stream().limit(3).collect(joining(", ")))
                        + (a.annulee() ? " (annulé par l'athlète)" : ""))
                .collect(joining("\n"));
    }

    private static String abrege(String seance) {
        return seance.length() > SEANCE_LONGUEUR_MAX ? seance.substring(0, SEANCE_LONGUEUR_MAX) : seance;
    }
}
