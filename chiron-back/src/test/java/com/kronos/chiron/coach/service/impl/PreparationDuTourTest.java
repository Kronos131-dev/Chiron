package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.model.ConversationMessage;
import com.kronos.chiron.coach.model.MessageRole;
import com.kronos.chiron.coach.persistence.ConversationMessageRepository;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.service.ContexteAthleteService;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.data.message.ChatMessage;
import dev.langchain4j.data.message.UserMessage;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class PreparationDuTourTest {

    @Mock
    private ConversationMessageRepository messages;
    @Mock
    private ActionCoachService actions;
    @Mock
    private ContexteAthleteService contexte;

    @InjectMocks
    private PreparationDuTourImpl preparation;

    private final Conversation conversation = Conversation.builder().id(42L).resumeJusqua(12L).build();
    private final List<ConversationMessage> passes = new ArrayList<>();

    @BeforeEach
    void setUp() {
        when(messages.findByConversationIdAndIdGreaterThanOrderByIdAsc(42L, 12L)).thenReturn(passes);
        when(contexte.decrire(7L)).thenReturn("Maintenant : jeudi.");
        when(actions.parTour(any(), any())).thenReturn(Map.of());
        dire(MessageRole.USER, "Salut", null);
        dire(MessageRole.AI, "On s'entraîne ?", "cle-1");
    }

    // WHY: tout ce qui change d'un message à l'autre doit rester à la fin. Le début de la demande, relu
    // depuis le cache du fournisseur, coûte dix fois moins cher.
    @Test
    void messages_twoTurnsInARow_shareTheSameBeginning() {
        List<ChatMessage> premier = preparer("8 à 80", null);
        dire(MessageRole.USER, "8 à 80", null);
        dire(MessageRole.AI, "Noté.", "cle-2");
        when(contexte.decrire(7L)).thenReturn("Maintenant : jeudi, une minute plus tard.");

        List<ChatMessage> second = preparer("Et 6 à 85", null);

        int commun = premier.size() - 1;
        assertThat(second.subList(0, commun)).isEqualTo(premier.subList(0, commun));
        assertThat(second.subList(commun, commun + 2)).containsExactly(UserMessage.from("8 à 80"),
                AiMessage.from("Noté."));
    }

    @Test
    void messages_context_travelsWithTheLastMessageOnly() {
        assertThat(dernier(preparer("8 à 80", null))).startsWith("<contexte>").contains("Maintenant : jeudi.")
                .contains("réponse : français").endsWith("</contexte>\n\n8 à 80");
    }

    @Test
    void messages_pastWritings_areRecalledWithTheirState() {
        when(actions.parTour(7L, List.of("cle-1"))).thenReturn(Map.of("cle-1", List.of(
                new ActionDto(12L, "enregistrerPesee", "Pesée", List.of("82,4 kg"), true, false),
                new ActionDto(13L, "enregistrerSeries", "Squat", List.of("8 à 80 kg"), false, true))));

        assertThat(dernier(preparer("Et ensuite ?", null))).contains("#12 Pesée : 82,4 kg\n")
                .contains("#13 Squat : 8 à 80 kg (annulé par l'athlète)");
    }

    @Test
    void messages_longConversation_startsWithItsSummary() {
        conversation.setResume("Il prépare un cycle de force.");

        assertThat(dernier(preparer("Ok", null))).contains("Il prépare un cycle de force.");
    }

    @Test
    void messages_sessionOnThePhone_isGivenAsData() {
        assertThat(dernier(preparer("Il me reste quoi ?", "Dips : 10 à faire"))).contains("Dips : 10 à faire")
                .contains("modifierSeanceEnCours");
    }

    @Test
    void messages_summaryThatNeverCame_keepsABoundedHistory() {
        for (int i = 0; i < 200; i++)
            dire(MessageRole.USER, "message " + i, null);

        assertThat(preparer("Ok", null)).hasSize(PreparationDuTourImpl.FENETRE_MAX + 2);
    }

    private List<ChatMessage> preparer(String message, String seance) {
        return preparation.messages(conversation, 7L, new ChatRequest(message, 42L, "fr", seance, "cle-x"));
    }

    private static String dernier(List<ChatMessage> messages) {
        return ((UserMessage) messages.getLast()).singleText();
    }

    private void dire(MessageRole role, String contenu, String cle) {
        passes.add(ConversationMessage.builder().role(role).content(contenu).cle(cle).build());
    }
}
