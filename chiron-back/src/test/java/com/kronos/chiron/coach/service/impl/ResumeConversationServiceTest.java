package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.model.ConversationMessage;
import com.kronos.chiron.coach.model.MessageRole;
import com.kronos.chiron.coach.persistence.ConversationMessageRepository;
import com.kronos.chiron.coach.persistence.ConversationRepository;
import com.kronos.chiron.core.exceptions.ErrorFactory;
import com.kronos.chiron.core.ia.DemandeStructuree;
import com.kronos.chiron.core.ia.ModeleStructure;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import tools.jackson.databind.json.JsonMapper;

import java.util.List;
import java.util.Optional;
import java.util.stream.LongStream;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyLong;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ResumeConversationServiceTest {

    @Mock
    private ConversationRepository conversations;
    @Mock
    private ConversationMessageRepository messages;
    @Mock
    private ModeleStructure modele;

    @InjectMocks
    private ResumeConversationServiceImpl resumes;

    private final Conversation conversation = Conversation.builder().id(42L).resume("Avant.").resumeJusqua(100L)
            .build();

    @BeforeEach
    void setUp() {
        when(conversations.findById(42L)).thenReturn(Optional.of(conversation));
        when(modele.configure()).thenReturn(true);
        when(modele.demander(any(), any())).thenAnswer(appel -> JsonMapper.builder().build()
                .readValue("{\"resume\":\"Il vise 100 kg.\"}", (Class<?>) appel.getArgument(1)));
    }

    @Test
    void resumerSiLongue_shortConversation_asksNothing() {
        ilYA(39);

        resumes.resumerSiLongue(42L, 7L);

        verify(modele, never()).demander(any(), any());
    }

    @Test
    void resumerSiLongue_longConversation_foldsTheOldHalfAndKeepsTheRest() {
        ilYA(40);

        resumes.resumerSiLongue(42L, 7L);

        verify(conversations).resumer(42L, "Il vise 100 kg.", 120L);
        ArgumentCaptor<DemandeStructuree> demande = ArgumentCaptor.forClass(DemandeStructuree.class);
        verify(modele).demander(demande.capture(), any());
        assertThat(demande.getValue().texte()).contains("Déjà résumé : Avant.").contains("message 120")
                .doesNotContain("message 121");
    }

    @Test
    void resumerSiLongue_modelUnavailable_leavesTheConversationAsItIs() {
        ilYA(60);
        doThrow(ErrorFactory.serviceUnavailable("panne", null)).when(modele).demander(any(), any());

        resumes.resumerSiLongue(42L, 7L);

        verify(conversations, never()).resumer(anyLong(), any(), anyLong());
    }

    private void ilYA(int nombre) {
        List<ConversationMessage> suite = LongStream.rangeClosed(101, 100 + nombre)
                .mapToObj(id -> ConversationMessage.builder().id(id).role(MessageRole.USER).content("message " + id)
                        .build())
                .toList();
        when(messages.findByConversationIdAndIdGreaterThanOrderByIdAsc(42L, 100L)).thenReturn(suite);
    }
}
