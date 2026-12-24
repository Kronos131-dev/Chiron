package com.kronos.chiron.core.ia;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;

import com.kronos.chiron.core.ia.model.AppelIa;
import com.kronos.chiron.core.ia.model.IssueIa;
import com.kronos.chiron.core.ia.service.MesureIa;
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
import java.util.concurrent.ConcurrentHashMap;

@Component
@Slf4j
public class ModeleStructure {

    private static final int JETONS_MAX = 3000;

    private final JsonMapper json;
    private final MesureIa mesure;
    private final List<Fournisseur> fournisseurs;

    public ModeleStructure(JsonMapper json, MesureIa mesure,
            @Value("${langchain4j.open-ai.chat-model.api-key:}") String cleOpenRouter,
            @Value("${langchain4j.open-ai.chat-model.base-url}") String urlOpenRouter,
            @Value("${chiron.ia.structure.modele:openai/gpt-6-luna}") String modele,
            @Value("${chiron.ia.structure.modele-photo:google/gemini-3.1-flash-lite}") String modelePhoto,
            @Value("${chiron.ia.structure.zdr:false}") boolean sansConservation,
            @Value("${chiron.ia.gemini.cle:}") String cleGemini,
            @Value("${chiron.ia.gemini.url:https://generativelanguage.googleapis.com/v1beta/openai}") String urlGemini,
            @Value("${chiron.ia.gemini.modele:gemini-3.1-flash-lite}") String modeleGemini) {
        this.json = json;
        this.mesure = mesure;
        List<Fournisseur> configures = new ArrayList<>();
        if (!cleOpenRouter.isBlank()) {
            configures.add(new Fournisseur("openrouter", modele, modelePhoto, urlOpenRouter, cleOpenRouter,
                    optionsOpenRouter(sansConservation), true));
        }
        if (!cleGemini.isBlank()) {
            configures
                    .add(new Fournisseur("gemini", modeleGemini, modeleGemini, urlGemini, cleGemini, Map.of(), false));
        }
        this.fournisseurs = List.copyOf(configures);
    }

    // WHY: « deny » écarte les hébergeurs qui entraînent leurs modèles sur les demandes. « zdr » va plus
    // loin, aucune conservation, mais OpenRouter répond 404 si aucun hébergeur du modèle ne le propose :
    // il s'allume une fois ce point vérifié. Ces champs lui sont propres, Gemini les refuserait.
    private static Map<String, Object> optionsOpenRouter(boolean sansConservation) {
        Map<String, Object> hebergeur = sansConservation
                ? Map.of("data_collection", "deny", "zdr", true)
                : Map.of("data_collection", "deny");
        return Map.of("provider", hebergeur, "reasoning", Map.of("enabled", false), "usage", Map.of("include", true),
                "temperature", 0);
    }

    public boolean configure() {
        return !fournisseurs.isEmpty();
    }

    public <T> T demander(DemandeStructuree demande, Class<T> type) {
        RuntimeException derniere = null;
        for (Fournisseur fournisseur : fournisseurs) {
            String modele = demande.photos().isEmpty() ? fournisseur.modeleTexte() : fournisseur.modelePhoto();
            AppelIa appel = AppelIa.builder().usage(demande.usage()).utilisateurId(demande.utilisateurId())
                    .modele(modele).issue(IssueIa.ECHEC).build();
            long debut = System.nanoTime();
            try {
                T lue = json.readValue(repondre(fournisseur, modele, demande, appel), type);
                appel.setIssue(IssueIa.REUSSITE);
                return lue;
            } catch (RestClientException | JacksonException | ChironTechnicalException e) {
                log.warn("IA_STRUCTUREE_ECHEC fournisseur={} modele={} : {}", fournisseur.nom(), modele,
                        e.getClass().getSimpleName());
                derniere = e;
            } finally {
                appel.setDureeMs((int) Duration.ofNanos(System.nanoTime() - debut).toMillis());
                mesure.noter(appel);
            }
        }
        throw serviceUnavailable("L'analyse n'est pas disponible pour l'instant", derniere);
    }

    // WHY: OpenRouter répond 200 avec un champ « error » quand l'hébergeur échoue en cours de route.
    private String repondre(Fournisseur fournisseur, String modele, DemandeStructuree demande, AppelIa appel) {
        JsonNode reponse = fournisseur.client(demande.delai()).post().uri("/chat/completions")
                .contentType(MediaType.APPLICATION_JSON).body(corps(fournisseur, modele, demande))
                .retrieve().body(JsonNode.class);
        if (reponse == null) throw new ChironTechnicalException("réponse vide");
        UsageRendu.lire(reponse.path("usage")).reporterSur(appel);
        String texte = reponse.at("/choices/0/message/content").asString("");
        if (texte.isBlank()) throw new ChironTechnicalException("réponse vide");
        return texte;
    }

    private static Map<String, Object> corps(Fournisseur fournisseur, String modele, DemandeStructuree demande) {
        Map<String, Object> corps = new LinkedHashMap<>(fournisseur.options());
        corps.put("model", modele);
        corps.put("max_tokens", JETONS_MAX);
        if (fournisseur.gardeLeCache()) corps.put("session_id", "chiron-" + demande.usage().name().toLowerCase());
        corps.put("messages", List.of(Map.of("role", "system", "content", demande.consigne()),
                Map.of("role", "user", "content", contenu(demande))));
        corps.put("response_format", Map.of("type", "json_schema",
                "json_schema", Map.of("name", "reponse", "strict", true, "schema", demande.schema())));
        return corps;
    }

    private static List<Map<String, Object>> contenu(DemandeStructuree demande) {
        List<Map<String, Object>> contenu = new ArrayList<>();
        contenu.add(Map.of("type", "text", "text", demande.texte()));
        for (String photo : demande.photos()) {
            contenu.add(Map.of("type", "image_url", "image_url", Map.of("url", photo)));
        }
        return contenu;
    }

    // WHY: la consigne d'un usage est longue et identique pour tous. Un même « session_id » ramène ces
    // demandes chez le même hébergeur, où elle est déjà en cache ; il ne désigne personne.
    private record Fournisseur(String nom, String modeleTexte, String modelePhoto, String url, String cle,
            Map<String, Object> options, boolean gardeLeCache, Map<Duration, RestClient> clients) {

        Fournisseur(String nom, String modeleTexte, String modelePhoto, String url, String cle,
                Map<String, Object> options, boolean gardeLeCache) {
            this(nom, modeleTexte, modelePhoto, url, cle, options, gardeLeCache, new ConcurrentHashMap<>());
        }

        RestClient client(Duration delai) {
            return clients.computeIfAbsent(delai, this::construire);
        }

        private RestClient construire(Duration delai) {
            SimpleClientHttpRequestFactory delais = new SimpleClientHttpRequestFactory();
            delais.setConnectTimeout(delai.compareTo(Duration.ofSeconds(5)) < 0 ? delai : Duration.ofSeconds(5));
            delais.setReadTimeout(delai);
            return RestClient.builder().requestFactory(delais).baseUrl(url)
                    .defaultHeader(HttpHeaders.AUTHORIZATION, "Bearer " + cle).build();
        }
    }
}
