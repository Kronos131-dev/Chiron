package com.kronos.chiron.coach.service.impl;

import java.util.concurrent.atomic.AtomicReference;
import java.util.concurrent.CompletableFuture;
import java.util.Map;
import java.util.List;
import com.kronos.chiron.core.ia.service.MesureIa;
import com.kronos.chiron.core.ia.model.UsageIa;
import com.kronos.chiron.core.exceptions.ErrorFactory;
import com.kronos.chiron.coach.service.ResumeConversationService;
import com.kronos.chiron.coach.service.PreparationDuTour;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.agent.MoteurCoach;
import com.kronos.chiron.coach.agent.Ecoute;
import com.kronos.chiron.coach.agent.DemandeCoach;
import com.kronos.chiron.coach.agent.AiUnavailableException;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.model.AgentType;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.service.ConversationService;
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
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.notNull;
import static org.mockito.ArgumentMatchers.contains;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.timeout;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class DiscussionServiceTest {

    private static final ActionDto SERIE = new ActionDto(5L, "enregistrerSeries", "Squat", List.of("8 à 80 kg"), true,
            false);

    @Mock
    private MoteurCoach moteur;
    @Mock
    private UtilisateurRepository utilisateurs;
    @Mock
    private ConversationService conversations;
    @Mock
    private PreparationDuTour preparation;
    @Mock
    private ActionCoachService actions;
    @Mock
    private ResumeConversationService resumes;
    @Mock
    private MesureIa mesure;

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
        when(moteur.repondre(any())).thenReturn("Noté.");
    }

    @Test
    void repondre_newMessage_asksTheCoachThenRecordsTheExchange() {
        when(actions.parTour(1L, List.of("cle-1"))).thenReturn(Map.of("cle-1", List.of(SERIE)));

        ChatResponse reponse = repondre(message("8 à 80", null, "cle-1"));

        assertThat(reponse).isEqualTo(new ChatResponse(42L, "Noté.", List.of(SERIE)));
        verify(conversations).recordExchange(42L, "8 à 80", "Noté.", "cle-1");
    }

    // WHY: c'est toute la protection contre les séries en double : le téléphone renvoie sa demande
    // quand la réponse s'est perdue, et la seconde ne doit rien réécrire.
    @Test
    void repondre_sameKeyAgain_tellsTheSavedReplyWithoutAskingTheCoach() {
        ChatResponse deja = new ChatResponse(42L, "Noté.", List.of(SERIE));
        when(conversations.reponseDejaDonnee(alice, "cle-1")).thenReturn(Optional.of(deja));
        Ecoute ecoute = mock(Ecoute.class);

        assertThat(discussion.repondre("alice", message("8 à 80", 42L, "cle-1"), ecoute)).isEqualTo(deja);

        verify(ecoute).texte("Noté.");
        verify(ecoute).action(SERIE);
        verifyNoInteractions(moteur);
    }

    @Test
    void repondre_sameKeyStillRunning_waitsForTheFirstReply() {
        AtomicReference<CompletableFuture<ChatResponse>> seconde = new AtomicReference<>();
        when(moteur.repondre(any())).thenAnswer(appel -> {
            seconde.set(CompletableFuture.supplyAsync(() -> repondre(message("8 à 80", 42L, "cle-1"))));
            verify(utilisateurs, timeout(2000).times(2)).findByUsername("alice");
            verify(conversations, timeout(2000).times(2)).reponseDejaDonnee(alice, "cle-1");
            Thread.sleep(50);
            return "Noté.";
        });

        assertThat(repondre(message("8 à 80", 42L, "cle-1")).reply()).isEqualTo("Noté.");

        assertThat(seconde.get().join().reply()).isEqualTo("Noté.");
        verify(moteur, times(1)).repondre(any());
    }

    @Test
    void repondre_writtenButReplyLost_saysSoAndRemembersTheKey() {
        when(moteur.repondre(any())).thenThrow(new AiUnavailableException("panne", null));
        when(actions.parTour(1L, List.of("cle-1"))).thenReturn(Map.of("cle-1", List.of(SERIE)));

        ChatResponse reponse = repondre(message("8 à 80", 42L, "cle-1"));

        assertThat(reponse.reply()).contains("J'ai écrit dans ton carnet");
        assertThat(reponse.actions()).containsExactly(SERIE);
        verify(conversations).recordExchange(42L, "8 à 80", reponse.reply(), "cle-1");
    }

    @Test
    void repondre_failureOnANewConversation_leavesNoEmptyConversation() {
        when(moteur.repondre(any())).thenThrow(new AiUnavailableException("panne", null));

        assertThatThrownBy(() -> repondre(message("Bonjour", null, "cle-1")))
                .isInstanceOf(AiUnavailableException.class);

        verify(conversations).delete(alice, 42L, AgentType.CHIRON);
        verify(conversations, never()).recordExchange(any(), any(), any(), any());
    }

    @Test
    void repondre_failureOnAnExistingConversation_keepsIt() {
        when(moteur.repondre(any())).thenThrow(new AiUnavailableException("panne", null));

        assertThatThrownBy(() -> repondre(message("Bonjour", 42L, "cle-1")))
                .isInstanceOf(AiUnavailableException.class);

        verify(conversations, never()).delete(any(), any(), any());
    }

    @Test
    void repondre_dailyLimitReached_createsNoConversation() {
        doThrow(ErrorFactory.tooManyRequests("Limite")).when(mesure).verifierQuota(1L);

        assertThatThrownBy(() -> repondre(message("Bonjour", null, "cle-1")))
                .isInstanceOf(ErrorResponseException.class);

        verify(conversations, never()).getOrCreate(any(), any(), any());
    }

    @Test
    void repondre_sessionHeldOnThePhone_locksTheWriting() {
        repondre(new ChatRequest("Il me reste quoi ?", 42L, "fr", "Dips : 10 x 0 à faire", "cle-1"));

        verify(moteur).repondre(argThat(demande -> demande.tour().seanceSurTelephone()
                && demande.usage() == UsageIa.SEANCE));
    }

    @Test
    void repondre_messageWithoutKey_stillGetsOneSoItsActionsCanBeFound() {
        repondre(message("Bonjour", 42L, null));

        verify(moteur).repondre(argThat(demande -> demande.tour().cle() != null));
        verify(conversations).recordExchange(eq(42L), eq("Bonjour"), eq("Noté."), notNull());
    }

    @Test
    void arreter_runningReply_isSeenByTheEngineAndKeepsWhatWasSaid() {
        when(moteur.repondre(any())).thenAnswer(appel -> {
            DemandeCoach demande = appel.getArgument(0);
            assertThat(demande.arretee().getAsBoolean()).isFalse();
            discussion.arreter("alice", "cle-1");
            assertThat(demande.arretee().getAsBoolean()).isTrue();
            return "";
        });

        assertThat(repondre(message("Raconte", 42L, "cle-1")).reply()).isEqualTo("Arrêté.");
    }

    @Test
    void repondre_blankMessage_isRefused() {
        assertThatThrownBy(() -> repondre(message("  ", null, "cle-1")))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verifyNoInteractions(moteur);
    }

    @Test
    void terminerLaSeance_asksInPlainWords() {
        discussion.terminerLaSeance("alice", new ChatRequest(null, 42L, "fr", null, null));

        verify(conversations).recordExchange(eq(42L), contains("séance est finie"), eq("Noté."), notNull());
    }

    private ChatResponse repondre(ChatRequest demande) {
        return discussion.repondre("alice", demande, Ecoute.MUETTE);
    }

    private static ChatRequest message(String message, Long conversationId, String cle) {
        return new ChatRequest(message, conversationId, "fr", null, cle);
    }
}
