package com.kronos.chiron.auth.client;

import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;
import static com.kronos.chiron.core.exceptions.ErrorFactory.unauthorized;

import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.MediaType;
import org.springframework.stereotype.Component;
import org.springframework.util.LinkedMultiValueMap;
import org.springframework.util.MultiValueMap;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.core.JacksonException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.util.Base64;
import java.util.Set;

@Component
public class GoogleClient {

    private static final Set<String> EMETTEURS = Set.of("https://accounts.google.com", "accounts.google.com");
    private static final long TOLERANCE_HORLOGE_SECONDES = 60;

    private final RestClient restClient;
    private final JsonMapper jsonMapper;
    private final Clock clock;
    private final String clientId;
    private final String clientSecret;
    private final String redirectUri;
    private final String authorizeUrl;
    private final String tokenUrl;

    public GoogleClient(RestClient.Builder restClientBuilder, JsonMapper jsonMapper, Clock clock,
            @Value("${google.client-id}") String clientId,
            @Value("${google.client-secret}") String clientSecret,
            @Value("${google.redirect-uri}") String redirectUri,
            @Value("${google.authorize-url}") String authorizeUrl,
            @Value("${google.token-url}") String tokenUrl) {
        this.restClient = restClientBuilder.build();
        this.jsonMapper = jsonMapper;
        this.clock = clock;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.redirectUri = redirectUri;
        this.authorizeUrl = authorizeUrl;
        this.tokenUrl = tokenUrl;
    }

    public String adresseDeConnexion(String etat, String defiPkce) {
        if (clientId.isBlank() || clientSecret.isBlank()) {
            throw serviceUnavailable("La connexion avec Google n'est pas configurée sur ce serveur.");
        }
        return UriComponentsBuilder.fromUriString(authorizeUrl)
                .queryParam("client_id", "{clientId}")
                .queryParam("redirect_uri", "{redirectUri}")
                .queryParam("response_type", "code")
                .queryParam("scope", "{scope}")
                .queryParam("state", "{etat}")
                .queryParam("code_challenge", "{defi}")
                .queryParam("code_challenge_method", "S256")
                .queryParam("prompt", "select_account")
                .encode()
                .buildAndExpand(clientId, redirectUri, "openid email profile", etat, defiPkce)
                .toUriString();
    }

    public IdentiteGoogle identifier(String code, String verificateurPkce) {
        MultiValueMap<String, String> formulaire = new LinkedMultiValueMap<>();
        formulaire.add("grant_type", "authorization_code");
        formulaire.add("client_id", clientId);
        formulaire.add("client_secret", clientSecret);
        formulaire.add("redirect_uri", redirectUri);
        formulaire.add("code", code);
        formulaire.add("code_verifier", verificateurPkce);
        try {
            JsonNode reponse = restClient.post()
                    .uri(tokenUrl)
                    .contentType(MediaType.APPLICATION_FORM_URLENCODED)
                    .body(formulaire)
                    .retrieve()
                    .body(JsonNode.class);
            return lireIdentite(reponse == null ? "" : reponse.path("id_token").asString(""));
        } catch (RestClientException e) {
            throw serviceUnavailable("Google n'a pas confirmé la connexion.", e);
        }
    }

    // WHY: la signature n'est pas revérifiée. Google l'autorise quand le jeton arrive directement de
    // son adresse d'échange, en HTTPS et avec le secret client. Un jeton reçu par un autre chemin,
    // l'application par exemple, ne doit jamais passer par ici.
    private IdentiteGoogle lireIdentite(String idToken) {
        JsonNode contenu = decoder(idToken);
        boolean valide = EMETTEURS.contains(contenu.path("iss").asString(""))
                && clientId.equals(contenu.path("aud").asString(""))
                && Instant.ofEpochSecond(contenu.path("exp").asLong(0)).plusSeconds(TOLERANCE_HORLOGE_SECONDES)
                        .isAfter(clock.instant())
                && !contenu.path("sub").asString("").isBlank()
                && !contenu.path("email").asString("").isBlank();
        if (!valide) {
            throw unauthorized("L'identité renvoyée par Google n'est pas valide.");
        }
        return new IdentiteGoogle(contenu.path("sub").asString(), contenu.path("email").asString(),
                contenu.path("email_verified").asBoolean(false), texteOuNull(contenu, "given_name"),
                texteOuNull(contenu, "family_name"));
    }

    private JsonNode decoder(String idToken) {
        String[] parties = idToken.split("\\.");
        if (parties.length != 3) {
            throw unauthorized("L'identité renvoyée par Google est illisible.");
        }
        try {
            return jsonMapper.readTree(new String(Base64.getUrlDecoder().decode(parties[1]), StandardCharsets.UTF_8));
        } catch (IllegalArgumentException | JacksonException e) {
            throw unauthorized("L'identité renvoyée par Google est illisible.");
        }
    }

    private static String texteOuNull(JsonNode contenu, String champ) {
        String texte = contenu.path(champ).asString("").strip();
        return texte.isEmpty() ? null : texte;
    }
}
