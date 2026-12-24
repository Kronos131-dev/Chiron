package com.kronos.chiron.seance.controller;

import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.CommandeSeanceDto;
import com.kronos.chiron.seance.model.TypeActionSeance;
import com.kronos.chiron.seance.service.CommandeSeanceService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = CommandeSeanceController.class, excludeAutoConfiguration = {SecurityAutoConfiguration.class})
class CommandeSeanceControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private CommandeSeanceService commandes;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void comprendre_phrase_rendLesActionsPourLeCompteConnecte() throws Exception {
        when(commandes.comprendre(eq("alice"), argThat(d -> d.exercices().getFirst().series().getFirst().faite())))
                .thenReturn(new CommandeSeanceDto(false, null,
                        List.of(new ActionSeanceDto(TypeActionSeance.AJOUTER_EXERCICE,
                                null, 1, "SUPERSET", 746L, "Curl poulie", null, 3, 25.0, 12, false, false))));

        envoyer("""
                {"phrase":"ajoute un curl en superset","courant":1,"exercices":[
                {"nom":"Dips","blockId":null,"blockType":null,"series":[{"poids":0,"reps":10,"faite":true}]}]}""")
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.actions[0].type").value("AJOUTER_EXERCICE"))
                .andExpect(jsonPath("$.actions[0].definitionId").value(746));
    }

    @Test
    void comprendre_phraseVide_estRefusee() throws Exception {
        envoyer("{\"phrase\":\" \",\"exercices\":[]}").andExpect(status().isBadRequest());

        verify(commandes, never()).comprendre(any(), any());
    }

    private ResultActions envoyer(String corps) throws Exception {
        return mockMvc.perform(post("/api/seances/commande").contentType(MediaType.APPLICATION_JSON).content(corps)
                .principal(new UsernamePasswordAuthenticationToken("alice", null)));
    }
}
