package com.kronos.chiron.coach.service;

import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.model.AgentType;
import com.kronos.chiron.coach.model.Conversation;
import com.kronos.chiron.coach.model.ConversationMessage;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.util.List;
import java.util.Optional;

public interface ConversationService {

    List<Conversation> listForUser(Utilisateur user, AgentType agent);

    Conversation getOrCreate(Utilisateur user, Long conversationId, AgentType agent);

    List<ConversationMessage> getMessages(Conversation conversation);

    List<ConversationMessage> getMessages(Utilisateur user, Long conversationId, AgentType agent);

    Optional<ChatResponse> reponseDejaDonnee(Utilisateur user, String cle);

    void recordExchange(Conversation conversation, String userMessage, String aiReply, String cle);

    void delete(Utilisateur user, Long conversationId, AgentType agent);
}
