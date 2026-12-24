package com.kronos.chiron.coach.service;

import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.model.Conversation;
import dev.langchain4j.data.message.ChatMessage;

import java.util.List;

public interface PreparationDuTour {

    List<ChatMessage> messages(Conversation conversation, Long utilisateurId, ChatRequest demande);
}
