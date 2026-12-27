package com.kronos.chiron.mcp.service.impl;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.CatalogueOutils.Issue;
import com.kronos.chiron.coach.tools.CatalogueOutils.Outil;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EnteteMcp;
import com.kronos.chiron.mcp.dto.ReponseMcp;
import com.kronos.chiron.mcp.service.AccesMcpService;
import dev.langchain4j.agent.tool.ToolSpecification;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.CsvSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.json.JsonMapper;

import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Set;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ServeurMcpTest {

    private static final JsonMapper JSON = JsonMapper.builder().build();
    private static final String ACTUELLE = "2026-07-28";
    private static final String META = """
            "_meta": {"io.modelcontextprotocol/protocolVersion": "2026-07-28",
                      "io.modelcontextprotocol/clientCapabilities": {}}""";
    private static final EnteteMcp ANCIEN = new EnteteMcp("2025-11-25", null, null);
    private static final CompteOuvert COMPLET = new CompteOuvert(7L, false);
    private static final CompteOuvert LECTURE_SEULE = new CompteOuvert(7L, true);

    @Mock
    private CatalogueOutils outils;
    @Mock
    private AccesMcpService acces;

    private ServeurMcpImpl serveur;

    @BeforeEach
    void setUp() {
        when(acces.emetteur()).thenReturn("https://chiron.test");
        when(outils.pour(Origine.ASSISTANT)).thenReturn(List.of(
                outil("enregistrerPesee", Nature.ECRITURE, true), outil("lireNotes", Nature.LECTURE, true),
                outil("oublierNote", Nature.DESTRUCTION, false)));
        serveur = new ServeurMcpImpl(outils, acces);
    }

    @ParameterizedTest
    @CsvSource({"2025-06-18, 2025-06-18", "2026-07-28, 2025-11-25", "1999-01-01, 2025-11-25"})
    void traiter_initialize_agreesOnAVersionWithAHandshake(String voulue, String retenue) {
        ReponseMcp reponse = serveur.traiter(new EnteteMcp(null, null, null), json("""
                {"jsonrpc": "2.0", "id": "a", "method": "initialize", "params": {"protocolVersion": "%s"}}
                """.formatted(voulue)), COMPLET);

        JsonNode corps = corps(reponse);
        assertThat(corps.at("/id").asString()).isEqualTo("a");
        assertThat(corps.at("/result/protocolVersion").asString()).isEqualTo(retenue);
        assertThat(corps.at("/result/instructions").asString()).contains("lireContexte", "enregistrerRepas");
        assertThat(corps.at("/result/capabilities").has("prompts")).isTrue();
    }

    @Test
    void traiter_discover_describesTheServerWithoutAHandshake() {
        JsonNode resultat = corps(actuelle("server/discover", null, "")).get("result");

        assertThat(resultat.at("/supportedVersions/0").asString()).isEqualTo(ACTUELLE);
        assertThat(resultat.at("/supportedVersions/1").asString()).isEqualTo("2025-11-25");
        assertThat(resultat.get("resultType").asString()).isEqualTo("complete");
        assertThat(resultat.get("ttlMs").asLong()).isPositive();
        assertThat(resultat.get("cacheScope").asString()).isEqualTo("private");
        assertThat(resultat.get("_meta").get("io.modelcontextprotocol/serverInfo").get("name").asString())
                .isEqualTo("chiron");
    }

    @Test
    void traiter_toolsList_describesWhatEachToolDoesToTheData() {
        JsonNode outils = corps(actuelle("tools/list", null, "")).at("/result/tools");

        assertThat(outils.values()).extracting(o -> o.get("name").asString())
                .containsExactly("enregistrerPesee", "lireNotes", "oublierNote");
        assertThat(outils.at("/0/outputSchema/type").asString()).isEqualTo("object");
        assertThat(outils.at("/0/annotations/idempotentHint").asBoolean()).isTrue();
        assertThat(outils.at("/1").has("outputSchema")).isFalse();
        assertThat(outils.at("/1/annotations/readOnlyHint").asBoolean()).isTrue();
        assertThat(outils.at("/1/inputSchema/additionalProperties").asBoolean()).isFalse();
        assertThat(outils.at("/2/annotations/destructiveHint").asBoolean()).isTrue();
        assertThat(outils.at("/2/annotations/idempotentHint").asBoolean()).isFalse();
    }

    @Test
    void traiter_olderClient_getsNoFieldOfTheNewerProtocol() {
        JsonNode resultat = corps(serveur.traiter(ANCIEN, demande("tools/list", ""), COMPLET)).get("result");

        assertThat(resultat.propertyNames()).containsExactly("tools");
    }

    @Test
    void traiter_toolCall_runsOnTheAccountOfTheTokenAndReportsTheAction() {
        when(outils.executer(eq("enregistrerPesee"), eq("{\"poids\":82.4}"), argThat(
                (Tour tour) -> tour.utilisateurId() == 7L && tour.origine() == Origine.ASSISTANT)))
                .thenReturn(new Issue("Pesée enregistrée",
                        new ActionDto(12L, "enregistrerPesee", "Pesée", List.of("82,4 kg"), true, false), false));

        JsonNode resultat = corps(actuelle("tools/call", "enregistrerPesee",
                "\"name\": \"enregistrerPesee\", \"arguments\": {\"poids\": 82.4}")).get("result");

        assertThat(resultat.get("isError").asBoolean()).isFalse();
        assertThat(resultat.at("/content/0/text").asString()).isEqualTo("Pesée enregistrée");
        assertThat(resultat.at("/structuredContent/action").asLong()).isEqualTo(12);
        assertThat(resultat.at("/structuredContent/annulable").asBoolean()).isTrue();
        assertThat(resultat.get("resultType").asString()).isEqualTo("complete");
    }

    @Test
    void traiter_toolThatShowsPictures_sendsThemAfterTheText() {
        byte[] jpeg = {(byte) 0xFF, (byte) 0xD8, 1};
        when(outils.executer(any(), any(), any())).thenReturn(new Issue("Planche 1", null, false, List.of(jpeg, jpeg)));

        JsonNode contenu = corps(serveur.traiter(ANCIEN, demande("tools/call", "\"name\": \"lireNotes\""), COMPLET))
                .at("/result/content");

        assertThat(contenu.values()).extracting(bloc -> bloc.get("type").asString())
                .containsExactly("text", "image", "image");
        assertThat(contenu.at("/1/mimeType").asString()).isEqualTo("image/jpeg");
        assertThat(Base64.getDecoder().decode(contenu.at("/1/data").asString())).isEqualTo(jpeg);
    }

    @Test
    void traiter_toolCallThatFails_isAnErrorTheModelCanRead() {
        when(outils.executer(any(), any(), any())).thenReturn(new Issue("Poids impossible.", null, true));

        JsonNode resultat = corps(serveur.traiter(ANCIEN, demande("tools/call", "\"name\": \"enregistrerPesee\""),
                COMPLET)).get("result");

        assertThat(resultat.get("isError").asBoolean()).isTrue();
        assertThat(resultat.at("/content/0/text").asString()).isEqualTo("Poids impossible.");
        assertThat(resultat.has("structuredContent")).isFalse();
    }

    @Test
    void traiter_readOnlyAccess_hidesAndRefusesEveryWriting() {
        JsonNode liste = corps(serveur.traiter(ANCIEN, demande("tools/list", ""), LECTURE_SEULE))
                .at("/result/tools");
        JsonNode appel = corps(serveur.traiter(ANCIEN, demande("tools/call", "\"name\": \"enregistrerPesee\""),
                LECTURE_SEULE)).get("result");
        String consignes = corps(serveur.traiter(ANCIEN, demande("initialize", ""), LECTURE_SEULE))
                .at("/result/instructions").asString();

        assertThat(liste.values()).extracting(o -> o.get("name").asString()).containsExactly("lireNotes");
        assertThat(appel.get("isError").asBoolean()).isTrue();
        assertThat(appel.at("/content/0/text").asString()).contains("lecture seule");
        assertThat(consignes).contains("lecture seule").doesNotContain("enregistrerRepas");
        verify(outils, never()).executer(any(), any(), any());
    }

    @Test
    void traiter_unknownVersion_namesTheSupportedOnes() {
        ReponseMcp reponse = serveur.traiter(new EnteteMcp("2030-01-01", null, null), demande("tools/list", ""),
                COMPLET);

        assertThat(reponse.statut()).isEqualTo(400);
        assertThat(corps(reponse).at("/error/code").asInt()).isEqualTo(-32022);
        assertThat(corps(reponse).at("/error/data/supported/0").asString()).isEqualTo(ACTUELLE);
        assertThat(corps(reponse).at("/error/data/requested").asString()).isEqualTo("2030-01-01");
    }

    @ParameterizedTest
    @CsvSource(value = {"null, tools/call, lireNotes", "2025-11-25, tools/call, lireNotes",
            "2026-07-28, null, lireNotes", "2026-07-28, tools/list, lireNotes", "2026-07-28, tools/call, null",
            "2026-07-28, tools/call, oublierNote",
            "2026-07-28, tools/call, =?base64?pas-du-base64?="}, nullValues = "null")
    void traiter_headersThatDisagreeWithTheBody_areRefused(String version, String methode, String nom) {
        ReponseMcp reponse = serveur.traiter(new EnteteMcp(version, methode, nom),
                demande("tools/call", "\"name\": \"lireNotes\", " + META), COMPLET);

        assertThat(reponse.statut()).isEqualTo(400);
        assertThat(corps(reponse).at("/error/code").asInt()).isEqualTo(-32020);
        verify(outils, never()).executer(any(), any(), any());
    }

    @Test
    void traiter_encodedNameHeader_isDecodedBeforeComparing() {
        when(outils.executer(any(), any(), any())).thenReturn(new Issue("ok", null, false));
        String code = "=?base64?" + Base64.getEncoder().encodeToString("lireNotes".getBytes(StandardCharsets.UTF_8))
                + "?=";

        assertThat(actuelle("tools/call", code, "\"name\": \"lireNotes\"").statut()).isEqualTo(200);
    }

    @ParameterizedTest
    @ValueSource(strings = {"\"_meta\": {}",
            "\"_meta\": {\"io.modelcontextprotocol/protocolVersion\": \"2026-07-28\"}"})
    void traiter_requestWithoutItsRequiredFields_isMalformed(String parametres) {
        ReponseMcp reponse = serveur.traiter(new EnteteMcp(ACTUELLE, "tools/list", null),
                demande("tools/list", parametres), COMPLET);

        assertThat(reponse.statut()).isEqualTo(400);
        assertThat(corps(reponse).at("/error/code").asInt()).isEqualTo(-32602);
    }

    @Test
    void traiter_unknownMethod_isNotFoundForANewerClientOnly() {
        ReponseMcp nouvelle = actuelle("ping", null, "");
        ReponseMcp ancienne = serveur.traiter(ANCIEN, demande("resources/list", ""), COMPLET);

        assertThat(nouvelle.statut()).isEqualTo(404);
        assertThat(ancienne.statut()).isEqualTo(200);
        assertThat(corps(nouvelle).at("/error/code").asInt()).isEqualTo(-32601);
        assertThat(corps(ancienne).at("/error/code").asInt()).isEqualTo(-32601);
    }

    @Test
    void traiter_notification_isAcknowledgedWithoutABody() {
        assertThat(serveur.traiter(ANCIEN, json("""
                {"jsonrpc": "2.0", "method": "notifications/initialized"}"""), COMPLET))
                .isEqualTo(new ReponseMcp(202, null));
    }

    @ParameterizedTest
    @ValueSource(strings = {"[]", "{}", "{\"id\": 1}", "\"texte\""})
    void traiter_somethingThatIsNotARequest_isRefused(String message) {
        assertThat(serveur.traiter(ANCIEN, json(message), COMPLET).statut()).isEqualTo(400);
    }

    @Test
    void traiter_unknownToolOrShapelessArguments_neverRuns() {
        assertThat(corps(serveur.traiter(ANCIEN, demande("tools/call", "\"name\": \"formater\""), COMPLET))
                .at("/error/code").asInt()).isEqualTo(-32602);
        assertThat(corps(serveur.traiter(ANCIEN,
                demande("tools/call", "\"name\": \"lireNotes\", \"arguments\": [1]"), COMPLET))
                .at("/error/code").asInt()).isEqualTo(-32602);
        verify(outils, never()).executer(any(), any(), any());
    }

    @Test
    void traiter_promptsList_offersEveryReadyMadeRequest() {
        JsonNode demandes = corps(serveur.traiter(ANCIEN, demande("prompts/list", ""), COMPLET))
                .at("/result/prompts");

        assertThat(demandes.values()).extracting(d -> d.get("name").asString()).containsExactly("bilan-semaine",
                "construire-programme", "analyser-video", "analyser-assiette", "preparer-seance",
                "seance-machines");
        assertThat(demandes.at("/1/arguments").size()).isEqualTo(3);
    }

    @Test
    void traiter_promptsGet_addsThePrecisionsThatWereGiven() {
        JsonNode resultat = corps(actuelle("prompts/get", "construire-programme",
                "\"name\": \"construire-programme\", \"arguments\": {\"seances\": \"4\", \"objectif\": \" \"}"))
                .get("result");

        String texte = resultat.at("/messages/0/content/text").asString();
        assertThat(resultat.at("/messages/0/role").asString()).isEqualTo("user");
        assertThat(texte).contains("creerProgramme", "(seances) : 4").doesNotContain("(objectif)", "(duree)");
        assertThat(resultat.get("resultType").asString()).isEqualTo("complete");
    }

    @Test
    void traiter_promptsGetUnknown_isRefused() {
        assertThat(corps(serveur.traiter(ANCIEN, demande("prompts/get", "\"name\": \"x\""), COMPLET))
                .at("/error/code").asInt()).isEqualTo(-32602);
    }

    private ReponseMcp actuelle(String methode, String nom, String parametres) {
        return serveur.traiter(new EnteteMcp(ACTUELLE, methode, nom),
                demande(methode, parametres.isEmpty() ? META : parametres + ", " + META), COMPLET);
    }

    private static JsonNode demande(String methode, String parametres) {
        return json("{\"jsonrpc\": \"2.0\", \"id\": 1, \"method\": \"" + methode + "\", \"params\": {" + parametres
                + "}}");
    }

    private static JsonNode json(String texte) {
        return JSON.readTree(texte);
    }

    private static JsonNode corps(ReponseMcp reponse) {
        return JSON.valueToTree(reponse.corps());
    }

    private static Outil outil(String nom, Nature nature, boolean rejouable) {
        return new Outil(ToolSpecification.builder().name(nom).description(nom).build(), nom, nature, rejouable,
                Set.of(Origine.ASSISTANT), null);
    }
}
