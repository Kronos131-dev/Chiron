package com.kronos.chiron.core.ia;

import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;

import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.client.SimpleClientHttpRequestFactory;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.time.Duration;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Component
@Slf4j
public class ModeleStructure {

    private static final int JETONS_MAX = 2000;

    private final JsonMapper json;
    private final List<Fournisseur> fournisseurs;

    public ModeleStructure(JsonMapper json,
            @Value("${langchain4j.open-ai.chat-model.api-key:}") String cleOpenRouter,
            @Value("${langchain4j.open-ai.chat-model.base-url}") String urlOpenRouter,
            @Value("${chiron.ia.structure.modele:openai/gpt-6-luna}") String modele,
            @Value("${chiron.ia.structure.modele-photo:google/gemini-3.1-flash-lite}") String modelePhoto,
            @Value("${chiron.ia.gemini.cle:}") String cleGemini,
            @Value("${chiron.ia.gemini.url:https://generativelanguage.googleapis.com/v1beta/openai}") String urlGemini,
            @Value("${chiron.ia.gemini.modele:gemini-3.1-flash-lite}") String modeleGemini) {
        this.json = json;
        List<Fournisseur> configures = new ArrayList<>();
        // WHY: « deny » écarte les hébergeurs qui conservent les demandes ; une photo de repas n'a
        // pas à servir d'entraînement. Le champ est propre à OpenRouter, Gemini le refuserait.
        if (!cleOpenRouter.isBlank()) {
            configures.add(new Fournisseur("openrouter", modele, modelePhoto, client(urlOpenRouter, cleOpenRouter),
                    Map.of("provider", Map.of("data_collection", "deny"), "reasoning", Map.of("enabled", false))));
        }
        if (!cleGemini.isBlank()) {
            configures
                    .add(new Fournisseur("gemini", modeleGemini, modeleGemini, client(urlGemini, cleGemini), Map.of()));
        }
        this.fournisseurs = List.copyOf(configures);
    }

    public <T> T demander(String consigne, String texte, String imageDataUrl, Map<String, Object> schema,
            Class<T> type) {
        List<Map<String, Object>> contenu = new ArrayList<>();
        contenu.add(Map.of("type", "text", "text", texte));
        if (imageDataUrl != null) {
            contenu.add(Map.of("type", "image_url", "image_url", Map.of("url", imageDataUrl)));
        }
        RuntimeException derniere = null;
        for (Fournisseur fournisseur : fournisseurs) {
            String modele = imageDataUrl == null ? fournisseur.modeleTexte() : fournisseur.modelePhoto();
            try {
                return json.readValue(repondre(fournisseur, modele, consigne, contenu, schema), type);
            } catch (RestClientException | JacksonException | IllegalStateException e) {
                log.warn("IA_STRUCTUREE_ECHEC fournisseur={} modele={} : {}", fournisseur.nom(), modele,
                        e.getClass().getSimpleName());
                derniere = e;
            }
        }
        throw serviceUnavailable("L'analyse n'est pas disponible pour l'instant", derniere);
    }

    // WHY: OpenRouter répond 200 avec un champ « error » quand l'hébergeur échoue en cours de route.
    private String repondre(Fournisseur fournisseur, String modele, String consigne, List<Map<String, Object>> contenu,
            Map<String, Object> schema) {
        Map<String, Object> corps = new LinkedHashMap<>(fournisseur.options());
        corps.put("model", modele);
        corps.put("max_tokens", JETONS_MAX);
        corps.put("messages", List.of(Map.of("role", "system", "content", consigne),
                Map.of("role", "user", "content", contenu)));
        corps.put("response_format", Map.of("type", "json_schema",
                "json_schema", Map.of("name", "reponse", "strict", true, "schema", schema)));
        JsonNode reponse = fournisseur.client().post().uri("/chat/completions")
                .contentType(MediaType.APPLICATION_JSON).body(corps).retrieve().body(JsonNode.class);
        String texte = reponse == null ? "" : reponse.at("/choices/0/message/content").asString("");
        if (texte.isBlank()) throw new IllegalStateException("réponse vide");
        return texte;
    }

    private static RestClient client(String url, String cle) {
        SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
        delais.setConnectTimeout(Duration.ofSeconds(5));
        delais.setReadTimeout(Duration.ofSeconds(25));
        return RestClient.builder().requestFactory(delais).baseUrl(url)
                .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + cle).build();
    }

    private record Fournisseur(String nom, String modeleTexte, String modelePhoto, RestClient client,
            Map<String, Object> options) {
    }
}
