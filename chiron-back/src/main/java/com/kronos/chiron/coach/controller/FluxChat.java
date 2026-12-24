package com.kronos.chiron.coach.controller;

import com.kronos.chiron.coach.agent.AiUnavailableException;
import com.kronos.chiron.coach.agent.Ecoute;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.dto.ChatResponse;
import lombok.extern.slf4j.Slf4j;
import org.springframework.http.MediaType;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.servlet.mvc.method.annotation.SseEmitter;

import java.io.IOException;
import java.time.Duration;
import java.util.Map;
import java.util.function.Supplier;

@Slf4j
class FluxChat implements Ecoute {

    private static final Duration DUREE_MAX = Duration.ofMinutes(5);
    private static final int INDISPONIBLE = 503;
    private static final int IMPREVU = 500;

    private final SseEmitter emetteur = new SseEmitter(DUREE_MAX.toMillis());
    private volatile boolean coupe;

    SseEmitter emetteur() {
        return emetteur;
    }

    void suivre(Supplier<ChatResponse> echange) {
        try {
            envoyer("fin", echange.get());
        } catch (ErrorResponseException e) {
            echouer(e.getStatusCode().value(), e.getBody().getDetail());
        } catch (AiUnavailableException e) {
            log.warn("COACH_INDISPONIBLE", e);
            echouer(INDISPONIBLE, e.getMessage());
        } catch (RuntimeException e) {
            log.error("COACH_ERREUR", e);
            echouer(IMPREVU, "Une erreur est survenue");
        } finally {
            if (!coupe) emetteur.complete();
        }
    }

    @Override
    public void conversation(Long id) {
        envoyer("conversation", Map.of("id", id));
    }

    @Override
    public void outil(String nom) {
        envoyer("outil", Map.of("nom", nom));
    }

    @Override
    public void texte(String morceau) {
        envoyer("texte", Map.of("morceau", morceau));
    }

    @Override
    public void action(ActionDto action) {
        envoyer("action", action);
    }

    private void echouer(int statut, String message) {
        envoyer("erreur", Map.of("statut", statut, "message", message == null ? "" : message));
    }

    // WHY: un téléphone qui perd le réseau n'arrête pas le coach. L'échange va au bout et se range dans la
    // conversation ; la même demande, renvoyée avec la même clé, retrouve sa réponse.
    private void envoyer(String nom, Object donnees) {
        if (coupe) return;
        try {
            emetteur.send(SseEmitter.event().name(nom).data(donnees, MediaType.APPLICATION_JSON));
        } catch (IOException | IllegalStateException e) {
            coupe = true;
            log.info("FLUX_COUPE le téléphone n'écoute plus : {}", e.getClass().getSimpleName());
        }
    }
}
