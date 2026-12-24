package com.kronos.chiron.core.ia;

import com.kronos.chiron.core.ia.model.AppelIa;
import com.kronos.chiron.core.ia.model.IssueIa;
import com.kronos.chiron.core.ia.model.UsageIa;
import com.kronos.chiron.core.ia.service.MesureIa;
import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;
import org.springframework.web.ErrorResponseException;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.io.IOException;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.nio.charset.StandardCharsets;
import java.util.ArrayDeque;
import java.util.ArrayList;
import java.util.Deque;
import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.atLeastOnce;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;

class ModeleStructureTest {

    private static final String REUSSIE = """
            {"choices":[{"message":{"content":"{\\"nom\\":\\"riz\\"}"}}],
             "usage":{"prompt_tokens":1200,"completion_tokens":30,"cost":0.00042,
                      "prompt_tokens_details":{"cached_tokens":1100}}}""";

    private final JsonMapper json = JsonMapper.builder().build();
    private final MesureIa mesure = mock(MesureIa.class);
    private final Deque<String> reponses = new ArrayDeque<>();
    private final List<JsonNode> demandes = new ArrayList<>();
    private HttpServer serveur;

    @BeforeEach
    void demarrer() throws IOException {
        serveur = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        serveur.createContext("/", echange -> {
            demandes.add(json.readTree(echange.getRequestBody().readAllBytes()));
            byte[] corps = reponses.pop().getBytes(StandardCharsets.UTF_8);
            echange.getResponseHeaders().add("Content-Type", "application/json");
            echange.sendResponseHeaders(200, corps.length);
            echange.getResponseBody().write(corps);
            echange.close();
        });
        serveur.start();
    }

    @AfterEach
    void arreter() {
        serveur.stop(0);
    }

    @Test
    void demander_answer_isReadAndItsCostRecorded() {
        reponses.add(REUSSIE);

        assertThat(modele("", false).demander(demande().build(), Aliment.class).nom()).isEqualTo("riz");

        assertThat(mesures()).singleElement().satisfies(appel -> {
            assertThat(appel.getIssue()).isEqualTo(IssueIa.REUSSITE);
            assertThat(appel.getUtilisateurId()).isEqualTo(7L);
            assertThat(appel.getJetonsEntree()).isEqualTo(1200);
            assertThat(appel.getJetonsCache()).isEqualTo(1100);
            assertThat(appel.getJetonsSortie()).isEqualTo(30);
            assertThat(appel.getCoutUsd()).isEqualByComparingTo("0.00042");
        });
    }

    @Test
    void demander_openRouter_forbidsTrainingAndKeepsTheCacheWarm() {
        reponses.add(REUSSIE);

        modele("", true).demander(demande().build(), Aliment.class);

        JsonNode envoyee = demandes.getFirst();
        assertThat(envoyee.at("/provider/data_collection").asString()).isEqualTo("deny");
        assertThat(envoyee.at("/provider/zdr").asBoolean()).isTrue();
        assertThat(envoyee.path("session_id").asString()).isEqualTo("chiron-oracle");
        assertThat(envoyee.at("/reasoning/enabled").asBoolean(true)).isFalse();
    }

    @Test
    void demander_photos_useTheVisionModel() {
        reponses.add(REUSSIE);

        modele("", false).demander(demande().photos(List.of("data:a", "data:b")).build(), Aliment.class);

        assertThat(demandes.getFirst().path("model").asString()).isEqualTo("vision");
        assertThat(demandes.getFirst().at("/messages/1/content")).hasSize(3);
    }

    // WHY: OpenRouter répond 200 avec un champ « error » quand l'hébergeur échoue en cours de route.
    @Test
    void demander_firstProviderFails_theSecondAnswersAndBothAreMeasured() {
        reponses.add("{\"error\":{\"message\":\"upstream\"}}");
        reponses.add(REUSSIE);

        assertThat(modele("cle-gemini", false).demander(demande().build(), Aliment.class).nom()).isEqualTo("riz");

        assertThat(mesures()).extracting(AppelIa::getIssue).containsExactly(IssueIa.ECHEC, IssueIa.REUSSITE);
        assertThat(demandes.get(1).has("session_id")).isFalse();
        assertThat(demandes.get(1).has("provider")).isFalse();
    }

    @Test
    void demander_everyProviderFails_saysItIsUnavailable() {
        reponses.add("{\"choices\":[]}");

        assertThatThrownBy(() -> modele("", false).demander(demande().build(), Aliment.class))
                .isInstanceOf(ErrorResponseException.class);
    }

    private List<AppelIa> mesures() {
        ArgumentCaptor<AppelIa> captor = ArgumentCaptor.forClass(AppelIa.class);
        verify(mesure, atLeastOnce()).noter(captor.capture());
        return captor.getAllValues();
    }

    private ModeleStructure modele(String cleGemini, boolean sansConservation) {
        String url = "http://" + serveur.getAddress().getHostString() + ":" + serveur.getAddress().getPort();
        return new ModeleStructure(json, mesure, "cle", url, "texte", "vision", sansConservation, cleGemini, url,
                "gemini");
    }

    private static DemandeStructuree.DemandeStructureeBuilder demande() {
        return DemandeStructuree.builder().usage(UsageIa.ORACLE).utilisateurId(7L).consigne("consigne").texte("riz")
                .schema(Map.of("type", "object"));
    }

    record Aliment(String nom) {
    }
}
