package com.kronos.chiron.seance.controller;

import com.kronos.chiron.seance.dto.ExercicePratiqueDto;
import com.kronos.chiron.seance.dto.JournalDuMoisDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.service.JournalService;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import com.kronos.chiron.security.JwtService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.http.MediaType;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.time.YearMonth;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = JournalController.class, excludeAutoConfiguration = {SecurityAutoConfiguration.class})
class JournalControllerTest {

    private static final Authentication ALICE = new UsernamePasswordAuthenticationToken("alice", null);

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private JournalService journalService;
    @MockitoBean
    private PassagePrecedentService passagePrecedentService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void passagePrecedent_exerciceDejaFait_litLeCompteConnecte() throws Exception {
        when(passagePrecedentService.dernierPassage("alice", 7L)).thenReturn(Optional.of(
                new PassagePrecedentDto(LocalDateTime.of(2026, 12, 22, 18, 0), null, 90, 105, 0)));

        mockMvc.perform(get("/api/journal/passage-precedent").param("definitionId", "7")
                .principal(ALICE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.meilleur1Rm").value(105));
    }

    @Test
    void passagePrecedent_exerciceJamaisFait_retourneSansContenu() throws Exception {
        when(passagePrecedentService.dernierPassage("alice", 7L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/journal/passage-precedent").param("definitionId", "7")
                .principal(ALICE))
                .andExpect(status().isNoContent());
    }

    @Test
    void getHistorique_litLeCompteDuJetonEtIgnoreLeNomRecu() throws Exception {
        when(journalService.getHistorique("alice")).thenReturn(List.of(new SeanceDto(1L, "Push Day", null,
                LocalDateTime.of(2025, 3, 1, 10, 0), null, 9, true, null, List.of())));

        mockMvc.perform(get("/api/journal/historique").param("username", "bob").principal(ALICE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").value("Push Day"));

        verify(journalService, never()).getHistorique("bob");
    }

    @Test
    void getHistorique_noSessions_returnsEmptyArray() throws Exception {
        when(journalService.getHistorique("alice")).thenReturn(List.of());

        mockMvc.perform(get("/api/journal/historique").principal(ALICE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void getMois_moisChoisi_litLeCompteDuJeton() throws Exception {
        when(journalService.getMois("alice", YearMonth.of(2026, 11))).thenReturn(
                new JournalDuMoisDto(YearMonth.of(2026, 11), YearMonth.of(2025, 1),
                        List.of(new SeanceDto(1L, "Push Day",
                                null, LocalDateTime.of(2026, 11, 3, 10, 0), null, 45, true, null, List.of()))));

        mockMvc.perform(get("/api/journal/mois").param("mois", "2026-11").principal(ALICE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.mois").value("2026-11"))
                .andExpect(jsonPath("$.premierMois").value("2025-01"))
                .andExpect(jsonPath("$.seances[0].titre").value("Push Day"));
    }

    @Test
    void getPratiques_unAutreNomDemande_litLeCompteDuJeton() throws Exception {
        when(journalService.getPratiques("alice")).thenReturn(List.of(new ExercicePratiqueDto(748L, 19)));

        mockMvc.perform(get("/api/journal/pratiques").param("username", "bob").principal(ALICE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].definitionId").value(748))
                .andExpect(jsonPath("$[0].fois").value(19));
    }

    @Test
    void getMois_moisIllisible_estRefuse() throws Exception {
        mockMvc.perform(get("/api/journal/mois").param("mois", "2026-13").principal(ALICE))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getLastPerformance_litLeCompteDuJetonEtIgnoreLeNomRecu() throws Exception {
        mockMvc.perform(get("/api/journal/last-performance").param("username", "bob").param("definitionId", "7")
                .principal(ALICE))
                .andExpect(status().isOk());

        verify(journalService).getLastPerformance("alice", 7L);
    }

    @Test
    void rattacherVideo_cleOuNull_attacheOuDetacheSurLeCompteDuJeton() throws Exception {
        UUID cle = UUID.randomUUID();

        mockMvc.perform(put("/api/journal/series/42/video").principal(ALICE).contentType(MediaType.APPLICATION_JSON)
                .content("{\"cle\": \"" + cle + "\"}")).andExpect(status().isNoContent());
        mockMvc.perform(put("/api/journal/series/42/video").principal(ALICE).contentType(MediaType.APPLICATION_JSON)
                .content("{\"cle\": null}")).andExpect(status().isNoContent());

        verify(journalService).rattacherVideo("alice", 42L, cle);
        verify(journalService).rattacherVideo("alice", 42L, null);
    }
}
