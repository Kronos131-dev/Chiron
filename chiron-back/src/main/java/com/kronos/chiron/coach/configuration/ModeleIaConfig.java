package com.kronos.chiron.coach.configuration;

import dev.langchain4j.model.chat.StreamingChatModel;
import dev.langchain4j.model.openai.OpenAiChatRequestParameters;
import dev.langchain4j.model.openai.OpenAiStreamingChatModel;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

import java.time.Duration;
import java.util.HashMap;
import java.util.Map;

@Configuration
public class ModeleIaConfig {

    public static final Duration DELAI_CONVERSATION = Duration.ofSeconds(90);

    private static final double TEMPERATURE = 0.3;
    private static final int JETONS_MAX = 3000;

    @Value("${langchain4j.open-ai.chat-model.api-key:}")
    private String cleApi;

    @Value("${langchain4j.open-ai.chat-model.base-url}")
    private String baseUrl;

    @Value("${langchain4j.open-ai.chat-model.model-name}")
    private String modele;

    @Value("${chiron.ia.conversation.raisonnement:false}")
    private boolean raisonnement;

    @Value("${chiron.ia.journaliser:false}")
    private boolean journaliser;

    @Bean
    public StreamingChatModel modeleConversation() {
        return OpenAiStreamingChatModel.builder()
                .apiKey(cleApi)
                .baseUrl(baseUrl)
                .modelName(modele)
                .timeout(DELAI_CONVERSATION)
                .customHeaders(Map.of("X-Title", "Chiron"))
                .logRequests(journaliser)
                .logResponses(journaliser)
                .build();
    }

    public String nomDuModele() {
        return modele;
    }

    // WHY: LangChain4j remplace d'un bloc les champs propres au fournisseur, il ne les fusionne pas. Ils
    // sont donc tous redonnés à chaque demande.
    public OpenAiChatRequestParameters.Builder parametres(Long conversationId) {
        return OpenAiChatRequestParameters.builder().temperature(TEMPERATURE).maxOutputTokens(JETONS_MAX)
                .customParameters(champsOpenRouter(conversationId));
    }

    // WHY: le coach lit des données de santé venues de Google, dont les règles interdisent tout
    // entraînement de modèle. « deny » et « zdr » limitent OpenRouter aux hébergeurs qui ne gardent
    // rien. « session_id » ramène une conversation chez le même hébergeur, où la consigne et les outils
    // sont déjà en cache ; fixer « provider.order » casserait ce mécanisme. Un autre fournisseur
    // refuserait ces champs.
    private Map<String, Object> champsOpenRouter(Long conversationId) {
        if (!baseUrl.contains("openrouter.ai")) return Map.of();
        Map<String, Object> champs = new HashMap<>(Map.of(
                "provider", Map.of("data_collection", "deny", "zdr", true),
                "reasoning", Map.of("enabled", raisonnement),
                "usage", Map.of("include", true)));
        if (conversationId != null) champs.put("session_id", "chiron-chat-" + conversationId);
        return champs;
    }
}
