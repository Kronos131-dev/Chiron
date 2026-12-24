package com.kronos.chiron.coach.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import com.kronos.chiron.coach.service.ConversationService;

import java.time.Clock;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.dto.ConversationMessageDto;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.model.AgentType;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.model.ConversationMessage;
import com.kronos.chiron.coach.model.MessageRole;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.coach.persistence.ConversationMessageRepository;
import com.kronos.chiron.coach.persistence.ConversationRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class ConversationServiceImpl implements ConversationService {

    private static final int TITLE_MAX_LENGTH = 80;

    private final ConversationRepository conversationRepository;
    private final ConversationMessageRepository conversationMessageRepository;
    private final ActionCoachService actions;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public List<Conversation> listForUser(Utilisateur user, AgentType agent) {
        return conversationRepository.findByUtilisateurAndAgentOrderByUpdatedAtDesc(user, agent);
    }

    @Transactional
    @Override
    public Conversation getOrCreate(Utilisateur user, Long conversationId, AgentType agent) {
        if (conversationId == null) {
            Conversation conv = Conversation.builder().utilisateur(user).agent(agent).build();
            return conversationRepository.save(conv);
        }
        return conversationRepository.findByIdAndUtilisateurAndAgent(conversationId, user, agent)
                .orElseThrow(() -> notFound("Conversation introuvable"));
    }

    @Transactional(readOnly = true)
    @Override
    public List<ConversationMessageDto> getMessages(Utilisateur user, Long conversationId, AgentType agent) {
        Conversation conv = conversationRepository.findByIdAndUtilisateurAndAgent(conversationId, user, agent)
                .orElseThrow(() -> notFound("Conversation introuvable"));
        List<ConversationMessage> messages = conversationMessageRepository.findByConversationOrderByCreatedAtAsc(conv);
        Map<String, List<ActionDto>> parTour = actions.parTour(user.getId(),
                messages.stream().map(ConversationMessage::getCle).filter(Objects::nonNull).toList());
        return messages.stream()
                .map(m -> new ConversationMessageDto(m.getRole().name(), m.getContent(),
                        m.getCle() == null ? List.of() : parTour.getOrDefault(m.getCle(), List.of())))
                .toList();
    }

    @Transactional(readOnly = true)
    @Override
    public Optional<ChatResponse> reponseDejaDonnee(Utilisateur user, String cle) {
        if (cle == null || cle.isBlank()) return Optional.empty();
        return conversationMessageRepository.findFirstByConversationUtilisateurAndCle(user, cle)
                .map(m -> new ChatResponse(m.getConversation().getId(), m.getContent(),
                        actions.parTour(user.getId(), List.of(cle)).getOrDefault(cle, List.of())));
    }

    @Transactional
    @Override
    public void recordExchange(Long conversationId, String userMessage, String aiReply, String cle) {
        Conversation conversation = conversationRepository.findById(conversationId)
                .orElseThrow(() -> notFound("Conversation introuvable"));
        save(conversation, MessageRole.USER, userMessage, null);
        save(conversation, MessageRole.AI, aiReply, cle);
        if (conversation.getTitre() == null || conversation.getTitre().isBlank()) {
            conversation.setTitre(deriveTitle(userMessage));
        }
        conversation.setUpdatedAt(LocalDateTime.now(clock));
    }

    @Transactional
    @Override
    public void delete(Utilisateur user, Long conversationId, AgentType agent) {
        Conversation conv = conversationRepository.findByIdAndUtilisateurAndAgent(conversationId, user, agent)
                .orElseThrow(() -> notFound("Conversation introuvable"));
        conversationRepository.delete(conv);
    }

    private void save(Conversation conversation, MessageRole role, String content, String cle) {
        conversationMessageRepository.save(ConversationMessage.builder()
                .conversation(conversation)
                .role(role)
                .content(content)
                .cle(cle)
                .build());
    }

    private String deriveTitle(String firstMessage) {
        String oneLine = firstMessage.strip().replaceAll("\\s+", " ");
        if (oneLine.length() <= TITLE_MAX_LENGTH) {
            return oneLine;
        }
        return oneLine.substring(0, TITLE_MAX_LENGTH - 1).strip() + "…";
    }
}
