package com.kronos.chiron.seance.controller;

import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.security.JwtService;
import java.time.Clock;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = JournalController.class, excludeAutoConfiguration = {SecurityAutoConfiguration.class})
class JournalControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SeanceRepository seanceRepository;
    @MockitoBean
    private ExerciceRepository exerciceRepository;
    @MockitoBean
    private UtilisateurRepository utilisateurRepository;
    @MockitoBean
    private SeanceMapper seanceMapper;
    @MockitoBean
    private Clock clock;
    @MockitoBean
    private PassagePrecedentService passagePrecedentService;
    @MockitoBean
    private DureeCompteeService dureeCompteeService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void passagePrecedent_exerciceDejaFait_litLeCompteConnecte() throws Exception {
        when(passagePrecedentService.dernierPassage("alice", 7L)).thenReturn(Optional.of(
                new PassagePrecedentDto(LocalDateTime.of(2026, 12, 22, 18, 0), null, 90, 105, 0)));

        mockMvc.perform(get("/api/journal/passage-precedent").param("definitionId", "7")
                .principal(new UsernamePasswordAuthenticationToken("alice", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.meilleur1Rm").value(105));
    }

    @Test
    void passagePrecedent_exerciceJamaisFait_retourneSansContenu() throws Exception {
        when(passagePrecedentService.dernierPassage("alice", 7L)).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/journal/passage-precedent").param("definitionId", "7")
                .principal(new UsernamePasswordAuthenticationToken("alice", null)))
                .andExpect(status().isNoContent());
    }

    @Test
    void getHistorique_returnsListOfSessions() throws Exception {
        Seance seance = new Seance();
        seance.setId(1L);
        seance.setTitre("Push Day");
        seance.setStartTime(LocalDateTime.of(2025, 3, 1, 10, 0));

        SeanceDto dto = new SeanceDto(1L, "Push Day", null, LocalDateTime.of(2025, 3, 1, 10, 0),
                null, 9, true, null, List.of());

        when(seanceRepository.findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc("alice"))
                .thenReturn(List.of(seance));
        when(seanceMapper.toDto(seance)).thenReturn(dto);
        when(dureeCompteeService.parSeance("alice", List.of(seance)))
                .thenReturn(Map.of(1L, new DureeSeanceDto(68, true)));

        mockMvc.perform(get("/api/journal/historique").param("username", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").value("Push Day"))
                .andExpect(jsonPath("$[0].id").value(1))
                .andExpect(jsonPath("$[0].duree.minutes").value(68))
                .andExpect(jsonPath("$[0].duree.estimee").value(true));
    }

    @Test
    void getHistorique_noSessions_returnsEmptyArray() throws Exception {
        when(seanceRepository.findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc("bob"))
                .thenReturn(List.of());

        mockMvc.perform(get("/api/journal/historique").param("username", "bob"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isArray())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void getHistorique_missingUsernameParam_returns400() throws Exception {
        mockMvc.perform(get("/api/journal/historique"))
                .andExpect(status().isBadRequest());
    }
}
