package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.agent.AiUnavailableException;
import com.kronos.chiron.coach.agent.ChironAgentRouter;
import com.kronos.chiron.coach.agent.ConversationMemoryManager;
import com.kronos.chiron.coach.agent.EcritureSansReponseException;
import com.kronos.chiron.coach.context.VoiceSessionContext;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.model.AgentType;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.service.ConversationService;
import com.kronos.chiron.coach.service.MemoryNoteService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.HttpStatus;
import org.springframework.web.ErrorResponseException;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyInt;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class DiscussionServiceTest {

    @Mock
    private ChironAgentRouter agent;
    @Mock
    private UtilisateurRepository utilisateurs;
    @Mock
    private MemoryNoteService notes;
    @Mock
    private ConversationService conversations;
    @Mock
    private ConversationMemoryManager memoire;
    @Mock
    private VoiceSessionContext seanceVocale;

    @InjectMocks
    private DiscussionServiceImpl discussion;

    private Utilisateur alice;
    private Conversation conversation;

    @BeforeEach
    void setUp() {
        alice = Utilisateur.builder().id(1L).username("alice").role(Role.USER).build();
        conversation = Conversation.builder().id(42L).agent(AgentType.CHIRON).build();
        when(utilisateurs.findByUsername("alice")).thenReturn(Optional.of(alice));
        when(conversations.getOrCreate(any(), any(), eq(AgentType.CHIRON))).thenReturn(conversation);
        when(notes.formatForPrompt(any(), anyInt())).thenReturn("");
        when(agent.chat(anyString(), anyString())).thenReturn("Noté.");
    }

    @Test
    void repondre_newMessage_asksTheCoachThenRecordsTheExchange() {
        ChatResponse reponse = discussion.repondre("alice", message("8 à 80", null, "cle-1"));

        assertThat(reponse).isEqualTo(new ChatResponse(42L, "Noté."));
        verify(agent).chat(eq("42"), contains("alice"));
        verify(conversations).recordExchange(conversation, "8 à 80", "Noté.", "cle-1");
    }

    // WHY: c'est toute la protection contre les séries en double : le téléphone renvoie sa demande
    // quand la réponse s'est perdue, et la seconde ne doit rien réécrire.
    @Test
    void repondre_sameKeyAgain_returnsTheSavedReplyWithoutAskingTheCoach() {
        when(conversations.reponseDejaDonnee(alice, "cle-1")).thenReturn(Optional.of(new ChatResponse(42L, "Noté.")));

        assertThat(discussion.repondre("alice", message("8 à 80", 42L, "cle-1")))
                .isEqualTo(new ChatResponse(42L, "Noté."));

        verifyNoInteractions(agent);
    }

    @Test
    void repondre_sameKeyStillRunning_isRefused() {
        when(agent.chat(anyString(), anyString())).thenAnswer(appel -> {
            assertThatThrownBy(() -> discussion.repondre("alice", message("8 à 80", 42L, "cle-1")))
                    .isInstanceOfSatisfying(ErrorResponseException.class,
                            e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
            return "Noté.";
        });

        assertThat(discussion.repondre("alice", message("8 à 80", 42L, "cle-1")).reply()).isEqualTo("Noté.");
    }

    @Test
    void repondre_writtenButReplyLost_saysSoAndRemembersTheKey() {
        when(agent.chat(anyString(), anyString())).thenThrow(new EcritureSansReponseException(null));

        ChatResponse reponse = discussion.repondre("alice", message("8 à 80", 42L, "cle-1"));

        assertThat(reponse.reply()).contains("J'ai écrit dans ton carnet");
        verify(conversations).recordExchange(conversation, "8 à 80", reponse.reply(), "cle-1");
    }

    @Test
    void repondre_failureOnANewConversation_leavesNoEmptyConversation() {
        when(agent.chat(anyString(), anyString())).thenThrow(new AiUnavailableException("panne", null));

        assertThatThrownBy(() -> discussion.repondre("alice", message("Bonjour", null, "cle-1")))
                .isInstanceOf(AiUnavailableException.class);

        verify(conversations).delete(alice, 42L, AgentType.CHIRON);
        verify(conversations, never()).recordExchange(any(), any(), any(), any());
    }

    @Test
    void repondre_failureOnAnExistingConversation_keepsIt() {
        when(agent.chat(anyString(), anyString())).thenThrow(new AiUnavailableException("panne", null));

        assertThatThrownBy(() -> discussion.repondre("alice", message("Bonjour", 42L, "cle-1")))
                .isInstanceOf(AiUnavailableException.class);

        verify(conversations, never()).delete(any(), any(), any());
    }

    @Test
    void repondre_sessionHeldOnThePhone_isGivenToTheCoachAndLocksTheWriting() {
        discussion.repondre("alice",
                new ChatRequest("Il me reste quoi ?", 42L, "fr", "Dips : 10 x 0 à faire", "cle-1"));

        verify(agent).chat(eq("42"), contains("Dips : 10 x 0 à faire"));
        verify(seanceVocale).setSeanceSurLeTelephone(true);
    }

    @Test
    void repondre_blankMessage_isRefused() {
        assertThatThrownBy(() -> discussion.repondre("alice", message("  ", null, "cle-1")))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verifyNoInteractions(agent);
    }

    @Test
    void terminerLaSeance_recordsAReadableSentenceInsteadOfTheCommand() {
        discussion.terminerLaSeance("alice", new ChatRequest(null, 42L, "fr", null, null));

        verify(conversations).recordExchange(conversation, "Terminer l'entraînement", "Noté.", null);
    }

    private static ChatRequest message(String message, Long conversationId, String cle) {
        return new ChatRequest(message, conversationId, "fr", null, cle);
    }
}
