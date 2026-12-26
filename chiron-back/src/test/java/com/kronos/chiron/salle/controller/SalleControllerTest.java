package com.kronos.chiron.salle.controller;

import com.kronos.chiron.salle.dto.MesSallesDto;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(value = SalleController.class, excludeAutoConfiguration = {SecurityAutoConfiguration.class})
@Import(JacksonAutoConfiguration.class)
class SalleControllerTest {

    private static final Authentication ALICE = new UsernamePasswordAuthenticationToken("alice", null);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SalleService salles;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void lire_rendLesSallesDuCompteDuJeton() throws Exception {
        when(salles.lire("alice")).thenReturn(new MesSallesDto(
                List.of(new SalleDto(1L, "Basic-Fit", List.of(new SalleExerciceDto(7L, "siège 4")), 12, null)), 3, 1L));

        mockMvc.perform(get("/api/salles").param("username", "bob").principal(ALICE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seancesSansSalle").value(3))
                .andExpect(jsonPath("$.habituelle").value(1))
                .andExpect(jsonPath("$.salles[0].exercices[0].repere").value("siège 4"));
    }

    @Test
    void creer_sansNom_estRefuse() throws Exception {
        mockMvc.perform(post("/api/salles").principal(ALICE).contentType(MediaType.APPLICATION_JSON)
                .content("{\"nom\": \"  \"}")).andExpect(status().isBadRequest());

        verify(salles, never()).creer(anyString(), any());
    }

    @Test
    void situer_sansSalle_detacheLaSeance() throws Exception {
        mockMvc.perform(put("/api/salles/seances/9").principal(ALICE).contentType(MediaType.APPLICATION_JSON)
                .content("{\"salleId\": null}")).andExpect(status().isNoContent());

        verify(salles).situer("alice", 9L, null);
    }
}
