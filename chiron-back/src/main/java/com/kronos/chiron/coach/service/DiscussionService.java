package com.kronos.chiron.coach.service;

import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;

public interface DiscussionService {

    ChatResponse repondre(String username, ChatRequest demande);

    ChatResponse terminerLaSeance(String username, ChatRequest demande);
}
