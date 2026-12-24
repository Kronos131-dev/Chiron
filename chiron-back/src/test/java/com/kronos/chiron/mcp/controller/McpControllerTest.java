package com.kronos.chiron.mcp.controller;

import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EnteteMcp;
import com.kronos.chiron.mcp.dto.ReponseMcp;
import com.kronos.chiron.mcp.service.AccesMcpService;
import com.kronos.chiron.mcp.service.ServeurMcp;
import com.kronos.chiron.security.JwtService;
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

import java.util.Map;
import java.util.Optional;

import static org.hamcrest.Matchers.containsString;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = McpController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class McpControllerTest {

    private static final String LISTE = "{\"jsonrpc\":\"2.0\",\"id\":1,\"method\":\"tools/list\"}";
    private static final CompteOuvert COMPTE = new CompteOuvert(7L, true);

    @Autowired
    private MockMvc mockMvc;
    @MockitoBean
    private AccesMcpService acces;
    @MockitoBean
    private ServeurMcp serveur;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void setUp() {
        when(acces.emetteur()).thenReturn("https://chiron.test");
        when(acces.ouvrir("bon")).thenReturn(Optional.of(COMPTE));
    }

    @Test
    void recevoir_withoutToken_pointsToTheDiscoveryDocument() throws Exception {
        mockMvc.perform(message(LISTE))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate",
                        containsString("https://chiron.test/.well-known/oauth-protected-resource/api/mcp")));
    }

    @Test
    void recevoir_expiredToken_saysSoToTheClient() throws Exception {
        mockMvc.perform(message(LISTE).header("Authorization", "Bearer perime"))
                .andExpect(status().isUnauthorized())
                .andExpect(header().string("WWW-Authenticate", containsString("invalid_token")));
    }

    @Test
    void recevoir_request_passesTheHeadersAndTheAccountOn() throws Exception {
        when(serveur.traiter(eq(new EnteteMcp("2026-07-28", "tools/call", "lireNotes")), any(), eq(COMPTE)))
                .thenReturn(new ReponseMcp(400, Map.of("jsonrpc", "2.0")));

        mockMvc.perform(message(LISTE).header("Authorization", "Bearer bon")
                .header("MCP-Protocol-Version", "2026-07-28").header("Mcp-Method", "tools/call")
                .header("Mcp-Name", "lireNotes"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.jsonrpc").value("2.0"));
    }

    @Test
    void recevoir_notification_answersWithoutABody() throws Exception {
        when(serveur.traiter(any(), any(), any())).thenReturn(new ReponseMcp(202, null));

        mockMvc.perform(message("{\"jsonrpc\":\"2.0\",\"method\":\"notifications/initialized\"}")
                .header("Authorization", "Bearer bon"))
                .andExpect(status().isAccepted())
                .andExpect(content().string(""));
    }

    @Test
    void recevoir_streamOrSessionEnd_isNotAllowed() throws Exception {
        mockMvc.perform(get("/api/mcp")).andExpect(status().isMethodNotAllowed());
        mockMvc.perform(delete("/api/mcp")).andExpect(status().isMethodNotAllowed());
    }

    private MockHttpServletRequestBuilder message(String corps) {
        return post("/api/mcp").contentType(MediaType.APPLICATION_JSON).content(corps);
    }
}
