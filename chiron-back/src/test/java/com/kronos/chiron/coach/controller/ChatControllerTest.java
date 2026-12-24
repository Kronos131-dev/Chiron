package com.kronos.chiron.coach.controller;

import java.nio.charset.StandardCharsets;
import org.springframework.test.web.servlet.MvcResult;
import com.kronos.chiron.core.exceptions.ErrorFactory;
import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.agent.Ecoute;
import tools.jackson.databind.json.JsonMapper;
import com.kronos.chiron.coach.dto.ChatRequest;
import com.kronos.chiron.coach.dto.ChatResponse;
import com.kronos.chiron.coach.service.DiscussionService;
import com.kronos.chiron.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.test.context.support.WithMockUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.List;
import java.util.Map;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Import({JacksonAutoConfiguration.class, ChatControllerTest.PrincipalResolverConfig.class})
@WebMvcTest(value = ChatController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class ChatControllerTest {

    /**
     * Le slice exclut la configuration de sécurité, ce qui retire aussi le résolveur de
     * {@code @AuthenticationPrincipal}. ChatController lit le principal ainsi ; sans ce
     * résolveur, Spring MVC tenterait d'instancier UserDetails comme un attribut de modèle.
     */
    @TestConfiguration
    static class PrincipalResolverConfig implements WebMvcConfigurer {
        @Override
        public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
            resolvers.add(new AuthenticationPrincipalArgumentResolver());
        }
    }

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JsonMapper objectMapper;

    @MockitoBean
    private DiscussionService discussion;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    @WithMockUser(username = "alice")
    void chat_validMessage_returnsTheReplyAndItsConversation() throws Exception {
        when(discussion.repondre("alice", new ChatRequest("Je commence", null, "fr", null, "cle-1"),
                Ecoute.MUETTE))
                .thenReturn(new ChatResponse(42L, "Séance enregistrée.", List.of()));

        mockMvc.perform(post("/api/chat").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(
                        Map.of("message", "Je commence", "language", "fr", "cle", "cle-1"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.conversationId").value(42))
                .andExpect(jsonPath("$.reply").value("Séance enregistrée."));
    }

    // WHY: une application Android déjà installée envoie un message sans clé ni séance.
    @Test
    @WithMockUser(username = "alice")
    void chat_messageFromAnOlderApp_isStillAccepted() throws Exception {
        when(discussion.repondre(eq("alice"), any(), any()))
                .thenReturn(new ChatResponse(42L, "OK", List.of()));

        mockMvc.perform(post("/api/chat").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"message\":\"Bonjour\",\"conversationId\":null,\"language\":\"fr\"}"))
                .andExpect(status().isOk());
    }

    @Test
    @WithMockUser(username = "alice")
    void chat_messageTooLong_isRefused() throws Exception {
        mockMvc.perform(post("/api/chat").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(Map.of("message", "a".repeat(8001)))))
                .andExpect(status().isBadRequest());
    }

    @Test
    @WithMockUser(username = "alice")
    void endSession_validUser_returnsTheReply() throws Exception {
        when(discussion.terminerLaSeance(eq("alice"), any())).thenReturn(new ChatResponse(42L, "Bien joué, soldat.",
                List.of()));

        mockMvc.perform(post("/api/end-session").with(csrf())
                .contentType(MediaType.APPLICATION_JSON)
                .content("{}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Bien joué, soldat."));
    }

    @Test
    @WithMockUser(username = "alice")
    void flux_reply_arrivesPieceByPieceThenWhole() throws Exception {
        ActionDto action = new ActionDto(5L, "enregistrerSeries", "Squat", List.of("8 à 80 kg"), true, false);
        when(discussion.repondre(eq("alice"), any(), any())).thenAnswer(appel -> {
            Ecoute ecoute = appel.getArgument(2);
            ecoute.conversation(42L);
            ecoute.outil("enregistrerSeries");
            ecoute.action(action);
            ecoute.texte("Noté");
            ecoute.texte(".");
            return new ChatResponse(42L, "Noté.", List.of(action));
        });

        String recu = suivreLeFlux();

        assertThat(recu.lines().filter(ligne -> ligne.startsWith("event:")))
                .containsExactly("event:conversation", "event:outil", "event:action", "event:texte", "event:texte",
                        "event:fin");
        assertThat(recu).contains("\"morceau\":\"Noté\"", "\"annulable\":true", "\"reply\":\"Noté.\"");
    }

    @Test
    @WithMockUser(username = "alice")
    void flux_failure_isToldInTheStreamWithoutInternalDetails() throws Exception {
        when(discussion.repondre(eq("alice"), any(), any()))
                .thenThrow(ErrorFactory.tooManyRequests("Limite du jour atteinte"))
                .thenThrow(new IllegalStateException("select * from utilisateur"));

        assertThat(suivreLeFlux()).contains("event:erreur", "\"statut\":429", "Limite du jour atteinte");
        assertThat(suivreLeFlux()).contains("event:erreur", "\"statut\":500").doesNotContain("select");
    }

    @Test
    @WithMockUser(username = "alice")
    void arreter_runningReply_isForwarded() throws Exception {
        mockMvc.perform(delete("/api/chat/flux/cle-1").with(csrf())).andExpect(status().isNoContent());

        verify(discussion).arreter("alice", "cle-1");
    }

    private String suivreLeFlux() throws Exception {
        MvcResult demande = mockMvc.perform(post("/api/chat/flux").with(csrf())
                .contentType(MediaType.APPLICATION_JSON).content("{\"message\":\"8 à 80\",\"cle\":\"cle-1\"}"))
                .andExpect(request().asyncStarted())
                .andExpect(header().string("X-Accel-Buffering", "no"))
                .andReturn();
        demande.getAsyncResult(5000);
        return demande.getResponse().getContentAsString(StandardCharsets.UTF_8);
    }
}
