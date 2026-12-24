package com.kronos.chiron.coach.controller;

import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.service.DiscussionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ChatController {

    private final DiscussionService discussion;

    @PostMapping("/chat")
    public ChatResponse chat(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody ChatRequest demande) {
        return discussion.repondre(moi.getUsername(), demande);
    }

    @PostMapping("/end-session")
    public ChatResponse endSession(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody ChatRequest demande) {
        return discussion.terminerLaSeance(moi.getUsername(), demande);
    }
}
