package com.kronos.chiron.coach.controller;

import com.kronos.chiron.coach.agent.Ecoute;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.service.DiscussionService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

@RestController
@RequestMapping("/api")
@RequiredArgsConstructor
public class ChatController {

    private final DiscussionService discussion;

    @PostMapping("/chat")
    public ChatResponse chat(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody ChatRequest demande) {
        return discussion.repondre(moi.getUsername(), demande, Ecoute.MUETTE);
    }

    // WHY: nginx et les relais mobiles gardent une réponse entière avant de la transmettre, sauf si cet
    // en-tête le leur interdit. Sans lui, les mots arriveraient tous à la fin.
    @PostMapping("/chat/flux")
    public ResponseEntity<SseEmitter> flux(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody ChatRequest demande) {
        FluxChat flux = new FluxChat();
        String username = moi.getUsername();
        Thread.startVirtualThread(() -> flux.suivre(() -> discussion.repondre(username, demande, flux)));
        return ResponseEntity.ok().cacheControl(CacheControl.noStore()).header("X-Accel-Buffering", "no")
                .body(flux.emetteur());
    }

    @DeleteMapping("/chat/flux/{cle}")
    public ResponseEntity<Void> arreter(@AuthenticationPrincipal UserDetails moi, @PathVariable String cle) {
        discussion.arreter(moi.getUsername(), cle);
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/end-session")
    public ChatResponse endSession(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody ChatRequest demande) {
        return discussion.terminerLaSeance(moi.getUsername(), demande);
    }
}
