package com.kronos.chiron.auth.client;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.ErrorResponseException;
import org.springframework.web.client.RestClient;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.Base64;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.hamcrest.Matchers.containsString;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.content;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.requestTo;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

class GoogleClientTest {

    private static final String JETONS = "https://oauth2.googleapis.com/token";
    private static final Instant MAINTENANT = Instant.parse("2026-12-23T12:00:00Z");
    private static final long DANS_UNE_HEURE = MAINTENANT.getEpochSecond() + 3600;

    private MockRestServiceServer serveur;
    private GoogleClient client;

    @BeforeEach
    void setUp() {
        RestClient.Builder builder = RestClient.builder();
        serveur = MockRestServiceServer.bindTo(builder).build();
        client = client(builder, "client-id");
    }

    private static GoogleClient client(RestClient.Builder builder, String clientId) {
        return new GoogleClient(builder, JsonMapper.builder().build(), Clock.fixed(MAINTENANT, ZoneOffset.UTC),
                clientId, "secret", "https://chiron.test/api/auth/google/callback",
                "https://accounts.google.com/o/oauth2/v2/auth", JETONS);
    }

    private void googleRepond(String emetteur, String audience, long expiration, String email) {
        String contenu = """
                {"iss":"%s","aud":"%s","exp":%d,"sub":"42","email":"%s","email_verified":true,
                "given_name":"Zoé"}""".formatted(emetteur, audience, expiration, email);
        String jeton = "e30." + Base64.getUrlEncoder().withoutPadding()
                .encodeToString(contenu.getBytes(StandardCharsets.UTF_8)) + ".signature";
        serveur.expect(requestTo(JETONS))
                .andExpect(content().string(containsString("code_verifier=verificateur")))
                .andRespond(withSuccess("{\"id_token\":\"" + jeton + "\"}", MediaType.APPLICATION_JSON));
    }

    @Test
    void adresseDeConnexion_neDemandeQueLIdentite() {
        var parametres = UriComponentsBuilder.fromUriString(client.adresseDeConnexion("etat", "defi"))
                .build().getQueryParams();

        assertThat(parametres.getFirst("scope")).isEqualTo("openid%20email%20profile");
        assertThat(parametres.getFirst("state")).isEqualTo("etat");
        assertThat(parametres.getFirst("code_challenge")).isEqualTo("defi");
        assertThat(parametres.getFirst("redirect_uri")).contains("chiron.test");
    }

    @Test
    void adresseDeConnexion_sansCleConfiguree_estIndisponible() {
        assertThatThrownBy(() -> client(RestClient.builder(), "").adresseDeConnexion("etat", "defi"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.SERVICE_UNAVAILABLE));
    }

    @Test
    void identifier_jetonValide_rendLIdentite() {
        googleRepond("https://accounts.google.com", "client-id", DANS_UNE_HEURE, "zoe@test.fr");

        assertThat(client.identifier("code", "verificateur"))
                .isEqualTo(new IdentiteGoogle("42", "zoe@test.fr", true, "Zoé", null));
    }

    @ParameterizedTest
    @CsvSource({"https://pirate.test,client-id,3600,zoe@test.fr", "accounts.google.com,autre-client,3600,zoe@test.fr",
            "accounts.google.com,client-id,-3600,zoe@test.fr", "accounts.google.com,client-id,3600,''"})
    void identifier_jetonDouteux_estRefuse(String emetteur, String audience, long decalage, String email) {
        googleRepond(emetteur, audience, MAINTENANT.getEpochSecond() + decalage, email);

        assertThatThrownBy(() -> client.identifier("code", "verificateur"))
                .isInstanceOf(ErrorResponseException.class);
    }

    @Test
    void identifier_codeRefuseParGoogle_estUneErreurPropre() {
        serveur.expect(requestTo(JETONS)).andRespond(withStatus(HttpStatus.BAD_REQUEST));

        assertThatThrownBy(() -> client.identifier("code", "verificateur"))
                .isInstanceOf(ErrorResponseException.class);
    }
}
