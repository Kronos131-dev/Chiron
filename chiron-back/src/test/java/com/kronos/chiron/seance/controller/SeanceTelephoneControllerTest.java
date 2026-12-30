package com.kronos.chiron.seance.controller;

import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.OrdreSeanceDto;
import com.kronos.chiron.seance.dto.RepereExerciceDto;
import com.kronos.chiron.seance.model.TypeActionSeance;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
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
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = SeanceTelephoneController.class, excludeAutoConfiguration = {SecurityAutoConfiguration.class})
class SeanceTelephoneControllerTest {

    private static final String RACINE = "/api/seances/en-cours";

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SeanceTelephoneService seances;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void suivre_seance_estGardeePourLeCompteConnecte() throws Exception {
        faire(put(RACINE).contentType(MediaType.APPLICATION_JSON).content("""
                {"cle":"k","titre":"Push","commenceeLe":"2026-12-30T10:00:00","salleId":null,"courant":1,"exercices":[
                {"id":"31","nom":"Dips","definitionId":2,"blockId":null,"blockType":null,"unilateral":false,
                "charges":null,"sansCharge":false,"series":[{"id":"x","poids":null,"reps":8,"faite":true}]}]}"""))
                .andExpect(status().isNoContent());

        verify(seances).suivre(eq("alice"), argThat(s -> s.exercices().getFirst().series().getFirst().faite()));
    }

    @Test
    void suivre_sansCle_estRefusee() throws Exception {
        faire(put(RACINE).contentType(MediaType.APPLICATION_JSON).content("{\"exercices\":[]}"))
                .andExpect(status().isBadRequest());

        verify(seances, never()).suivre(any(), any());
    }

    @Test
    void ordres_enAttente_sontRendusAvecLeursReperes() throws Exception {
        when(seances.ordresEnAttente("alice", "k")).thenReturn(List.of(new OrdreSeanceDto(5L,
                List.of(new ActionSeanceDto(TypeActionSeance.DELIER, 1, null, null, null, "", null, null, null, null,
                        false, false)),
                List.of(new RepereExerciceDto("31", List.of("x"))))));

        faire(get(RACINE + "/ordres").param("cle", "k")).andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(5))
                .andExpect(jsonPath("$[0].reperes[0].series[0]").value("x"));
    }

    @Test
    void conclure_puisOublier_passentAuService() throws Exception {
        faire(put(RACINE + "/ordres/5").contentType(MediaType.APPLICATION_JSON).content("{\"applique\":true}"))
                .andExpect(status().isNoContent());
        faire(delete(RACINE).param("cle", "k")).andExpect(status().isNoContent());

        verify(seances).conclure("alice", 5L, true);
        verify(seances).oublier("alice", "k");
    }

    private ResultActions faire(MockHttpServletRequestBuilder requete) throws Exception {
        return mockMvc.perform(requete.principal(new UsernamePasswordAuthenticationToken("alice", null)));
    }
}
