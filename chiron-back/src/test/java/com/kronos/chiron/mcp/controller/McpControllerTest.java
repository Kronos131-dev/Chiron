package com.kronos.chiron.mcp.controller;

import com.kronos.chiron.mcp.service.AccesMcpService;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.CatalogueOutils.Issue;
import com.kronos.chiron.coach.tools.CatalogueOutils.Outil;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.security.JwtService;
import dev.langchain4j.agent.tool.ToolSpecification;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;
import java.util.Optional;
import java.util.Set;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = McpController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class McpControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @MockitoBean
    private AccesMcpService acces;
    @MockitoBean
    private CatalogueOutils outils;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void setUp() {
        when(acces.emetteur()).thenReturn("https://chiron.test");
        when(acces.utilisateurDe("bon")).thenReturn(Optional.of(7L));
        when(outils.pour(Origine.ASSISTANT)).thenReturn(List.of(new Outil(
                ToolSpecification.builder().name("lireNotes").description("Lit les notes").build(), "Lire les notes",
                Nature.LECTURE, Set.of(Origine.ASSISTANT), null)));
    }

    @Test
    void recevoir_withoutToken_pointsToTheDiscoveryDocument() throws Exception {
        mockMvc.perform(message("{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate",
                        containsString("https://chiron.test/.well-known/oauth-protected-resource/api/mcp")));
    }

    @Test
    void recevoir_initialize_acceptsTheVersionOfTheClient() throws Exception {
        mockMvc.perform(connecte("{\"jsonrpc\":\"2.0\",\"id\":\"a\",\"method\":\"initialize\","
                + "\"params\":{\"protocolVersion\":\"2025-06-18\"}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value("a"))
                .andExpect(jsonPath("$.result.protocolVersion").value("2025-06-18"));
    }

    @Test
    void recevoir_newerProtocol_namesTheSupportedVersions() throws Exception {
        mockMvc.perform(connecte("{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}")
                .header("MCP-Protocol-Version", "2026-07-28"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.error.code").value(-32022))
                .andExpect(jsonPath("$.error.data.supported[0]").value("2025-11-25"));
    }

    @Test
    void recevoir_notification_isAcknowledgedWithoutABody() throws Exception {
        mockMvc.perform(connecte("{\"jsonrpc\":\"2.0\",\"method\":\"notifications/initialized\"}"))
                .andExpect(status().isAccepted());
    }

    @Test
    void recevoir_toolCall_runsOnTheAccountOfTheToken() throws Exception {
        when(outils.executer(eq("lireNotes"), eq("{\"type\":\"BLESSURE\"}"), argThat(
                (Tour tour) -> tour.utilisateurId() == 7L && tour.origine() == Origine.ASSISTANT)))
                .thenReturn(new Issue("Épaule droite", null, false));

        mockMvc.perform(connecte("{\"jsonrpc\":\"2.0\",\"id\":2,\"method\":\"tools/call\",\"params\":"
                + "{\"name\":\"lireNotes\",\"arguments\":{\"type\":\"BLESSURE\"}}}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.result.isError").value(false))
                .andExpect(jsonPath("$.result.content[0].text").value("Épaule droite"));
    }

    @Test
    void recevoir_toolsList_returnsTheCatalogue() throws Exception {
        mockMvc.perform(connecte("{\"jsonrpc\":\"2.0\",\"id\":3,\"method\":\"tools/list\"}"))
                .andExpect(jsonPath("$.result.tools[0].name").value("lireNotes"))
                .andExpect(jsonPath("$.result.tools[0].annotations.readOnlyHint").value(true));
    }

    private MockHttpServletRequestBuilder connecte(String corps) {
        return message(corps).header("Authorization", "Bearer bon");
    }

    private MockHttpServletRequestBuilder message(String corps) {
        return post("/api/mcp").contentType(MediaType.APPLICATION_JSON).content(corps);
    }
}
