package com.kronos.chiron.coach.agent;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import com.kronos.chiron.core.ia.model.AppelIa;
import dev.langchain4j.data.message.AiMessage;
import dev.langchain4j.exception.TimeoutException;
import dev.langchain4j.model.chat.response.ChatResponse;
import dev.langchain4j.model.chat.response.PartialResponse;
import dev.langchain4j.model.chat.response.PartialResponseContext;
import dev.langchain4j.model.chat.response.PartialToolCall;
import dev.langchain4j.model.chat.response.PartialToolCallContext;
import dev.langchain4j.model.chat.response.StreamingChatResponseHandler;
import dev.langchain4j.model.chat.response.StreamingHandle;
import lombok.RequiredArgsConstructor;

import java.time.Duration;
import java.util.concurrent.CompletableFuture;
import java.util.concurrent.CompletionException;
import java.util.concurrent.TimeUnit;

@RequiredArgsConstructor
class LectureDuFlux implements StreamingChatResponseHandler {

    private final DemandeCoach demande;
    private final StringBuilder dit;
    private final AppelIa appel;
    private final long debut;

    private final CompletableFuture<ChatResponse> issue = new CompletableFuture<>();
    private volatile boolean parle;
    private volatile boolean abandonne;

    ChatResponse attendre(Duration delai) {
        try {
            return issue.orTimeout(delai.toMillis(), TimeUnit.MILLISECONDS).join();
        } catch (CompletionException e) {
            abandonne = true;
            if (e.getCause() instanceof RuntimeException echec) throw echec;
            throw new TimeoutException(e.getCause());
        }
    }

    boolean aParle() {
        return parle;
    }

    @Override
    public void onPartialResponse(PartialResponse morceau, PartialResponseContext contexte) {
        if (coupe(contexte.streamingHandle())) return;
        String texte = morceau.text();
        if (!parle) {
            if (texte.isBlank()) return;
            parle = true;
            if (appel.getPremierMotMs() == null) appel.setPremierMotMs(ecoulees(debut));
            if (!dit.isEmpty()) texte = "\n\n" + texte.stripLeading();
        }
        dit.append(texte);
        demande.ecoute().texte(texte);
    }

    @Override
    public void onPartialToolCall(PartialToolCall morceau, PartialToolCallContext contexte) {
        coupe(contexte.streamingHandle());
    }

    // WHY: OpenRouter rend parfois un flux terminé sans un mot quand l'hébergeur lâche en route. Le
    // prendre pour une réponse afficherait une bulle vide.
    @Override
    public void onCompleteResponse(ChatResponse reponse) {
        if (parle || reponse.aiMessage().hasToolExecutionRequests()) issue.complete(reponse);
        else
            issue.completeExceptionally(new ChironTechnicalException("réponse vide"));
    }

    @Override
    public void onError(Throwable erreur) {
        issue.completeExceptionally(erreur);
    }

    // WHY: un flux annulé ne prévient plus personne. C'est à nous de rendre la main, avec ce qui a déjà
    // été dit et sans les outils que le modèle demandait.
    private boolean coupe(StreamingHandle robinet) {
        if (!abandonne && !demande.arretee().getAsBoolean()) return false;
        robinet.cancel();
        issue.complete(ChatResponse.builder().aiMessage(AiMessage.from("")).build());
        return true;
    }

    static int ecoulees(long debut) {
        return (int) Duration.ofNanos(System.nanoTime() - debut).toMillis();
    }
}
