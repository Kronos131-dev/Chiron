package com.kronos.chiron.programme.controller;

import tools.jackson.databind.json.JsonMapper;
import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.exercice.dto.MuscleSolliciteDto;
import com.kronos.chiron.programme.dto.ApercuExerciceDto;
import com.kronos.chiron.programme.dto.PropositionSeanceDto;
import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.core.exceptions.GlobalExceptionHandler;
import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.programme.service.ProgrammeService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.http.MediaType;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.web.servlet.MockMvc;

import java.util.List;
import java.util.Map;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.forbidden;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static org.mockito.ArgumentMatchers.*;
import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Import({JacksonAutoConfiguration.class, GlobalExceptionHandler.class})
@WebMvcTest(value = ProgrammeController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class ProgrammeControllerTest {

    @Autowired
    private MockMvc mockMvc;
    @Autowired
    private JsonMapper objectMapper;

    @MockitoBean
    private ProgrammeService programmeService;
    @MockitoBean
    private SeanceMapper seanceMapper;
    @MockitoBean
    private AuthenticatedUserService authenticatedUserService;
    @MockitoBean
    private DureeCompteeService dureeCompteeService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void connecterAlice() {
        when(authenticatedUserService.getAuthenticatedUsername()).thenReturn("alice");
    }

    private SeanceDto buildSeanceDto() {
        return new SeanceDto(1L, "Push Day", null, null, null, 1, false, null, List.of());
    }

    @Test
    void getProgrammes_returnsOk() throws Exception {
        Seance seance = new Seance();
        seance.setTitre("Push Day");

        when(programmeService.getProgrammes("alice")).thenReturn(List.of(seance));
        when(seanceMapper.toDto(seance)).thenReturn(buildSeanceDto());

        mockMvc.perform(get("/api/programmes").param("username", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").value("Push Day"));
    }

    @Test
    void getProgrammes_emptyList_returnsEmptyArray() throws Exception {
        when(programmeService.getProgrammes("alice")).thenReturn(List.of());

        mockMvc.perform(get("/api/programmes").param("username", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$").isEmpty());
    }

    @Test
    void getPreparees_isNotMistakenForAProgrammeId() throws Exception {
        when(programmeService.getPropositionsPreparees("alice")).thenReturn(List.of(
                new PropositionSeanceDto(9L, "Jambes du jour", 12, List.of(), List.of(), null, false)));

        mockMvc.perform(get("/api/programmes/preparees"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(9))
                .andExpect(jsonPath("$[0].titre").value("Jambes du jour"));
    }

    @Test
    void getPropositions_readsTheAuthenticatedAthlete() throws Exception {
        when(programmeService.getPropositions("alice")).thenReturn(List.of(
                new PropositionSeanceDto(3L, "Pull", 18,
                        List.of(new ApercuExerciceDto(560L, "Tractions", 4, 6, 8, 0, 0)),
                        List.of(new MuscleSolliciteDto("DOS", 4)),
                        null,
                        true)));

        mockMvc.perform(get("/api/programmes/propositions"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].titre").value("Pull"))
                .andExpect(jsonPath("$[0].exercices[0].nom").value("Tractions"))
                .andExpect(jsonPath("$[0].exercices[0].exerciceDefinitionId").value(560))
                .andExpect(jsonPath("$[0].muscles[0].muscle").value("DOS"))
                .andExpect(jsonPath("$[0].suggeree").value(true));
    }

    @Test
    void creerProgramme_success_returns200() throws Exception {
        Seance saved = new Seance();
        saved.setId(42L);
        when(programmeService.sauvegarderProgramme(eq("alice"), any(), any())).thenReturn(saved);

        mockMvc.perform(post("/api/programmes")
                .param("username", "alice")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(buildSeanceDto())))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("42")));
    }

    @Test
    void creerProgramme_serviceThrows_propagatesStatus() throws Exception {
        when(programmeService.sauvegarderProgramme(any(), any(), any()))
                .thenThrow(badRequest("Save failed"));

        mockMvc.perform(post("/api/programmes")
                .param("username", "alice")
                .contentType(MediaType.APPLICATION_JSON)
                .content(objectMapper.writeValueAsString(buildSeanceDto())))
                .andExpect(status().isBadRequest());
    }

    @Test
    void getProgrammeById_returnsOk() throws Exception {
        Seance seance = new Seance();
        seance.setId(1L);
        when(programmeService.getProgrammeById(1L, "alice")).thenReturn(seance);
        when(seanceMapper.toDto(seance)).thenReturn(buildSeanceDto());

        mockMvc.perform(get("/api/programmes/1").param("username", "alice"))
                .andExpect(status().isOk());
    }

    @Test
    void getProgrammeById_sessionLeftOpen_carriesItsOwnersUsualDuration() throws Exception {
        Seance seance = Seance.builder().id(1L).historique(true)
                .utilisateur(Utilisateur.builder().username("bob").build()).build();
        when(programmeService.getProgrammeById(1L, "alice")).thenReturn(seance);
        when(seanceMapper.toDto(seance)).thenReturn(buildSeanceDto());
        when(dureeCompteeService.parSeance("bob", List.of(seance)))
                .thenReturn(Map.of(1L, new DureeSeanceDto(68, true)));

        mockMvc.perform(get("/api/programmes/1").param("username", "alice"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.duree.minutes").value(68))
                .andExpect(jsonPath("$.duree.estimee").value(true));
    }

    @Test
    void getProgrammeById_serviceThrows_propagatesStatus() throws Exception {
        when(programmeService.getProgrammeById(1L, "alice"))
                .thenThrow(notFound("Not found"));

        mockMvc.perform(get("/api/programmes/1").param("username", "alice"))
                .andExpect(status().isNotFound());
    }

    @Test
    void copyProgramme_success_returns200() throws Exception {
        Seance copied = new Seance();
        copied.setId(99L);
        when(programmeService.copyProgramme(1L, "alice")).thenReturn(copied);

        mockMvc.perform(post("/api/programmes/1/copy").param("targetUsername", "bob"))
                .andExpect(status().isOk())
                .andExpect(content().string(org.hamcrest.Matchers.containsString("99")));
    }

    @Test
    void copyProgramme_serviceThrows_propagatesStatus() throws Exception {
        when(programmeService.copyProgramme(1L, "alice"))
                .thenThrow(forbidden("Private profile"));

        mockMvc.perform(post("/api/programmes/1/copy").param("targetUsername", "bob"))
                .andExpect(status().isForbidden());
    }

    @Test
    void deleteProgramme_success_returns200() throws Exception {
        doNothing().when(programmeService).deleteProgramme(1L, "alice");

        mockMvc.perform(delete("/api/programmes/1").param("username", "alice"))
                .andExpect(status().isOk());
    }

    @Test
    void deleteProgramme_serviceThrows_propagatesStatus() throws Exception {
        doThrow(forbidden("Access denied")).when(programmeService).deleteProgramme(1L, "alice");

        mockMvc.perform(delete("/api/programmes/1").param("username", "alice"))
                .andExpect(status().isForbidden());
    }

    @Test
    void reorderProgrammes_success_returns200_andForwardsOrderedIds() throws Exception {
        doNothing().when(programmeService).reorderProgrammes(eq("alice"), anyList());

        mockMvc.perform(put("/api/programmes/order")
                .param("username", "alice")
                .contentType(MediaType.APPLICATION_JSON)
                .content("[3, 1, 2]"))
                .andExpect(status().isOk());

        verify(programmeService).reorderProgrammes("alice", List.of(3L, 1L, 2L));
    }

    @Test
    void reorderProgrammes_serviceThrows_propagatesStatus() throws Exception {
        doThrow(forbidden("Access denied"))
                .when(programmeService).reorderProgrammes(eq("alice"), anyList());

        mockMvc.perform(put("/api/programmes/order")
                .param("username", "alice")
                .contentType(MediaType.APPLICATION_JSON)
                .content("[1]"))
                .andExpect(status().isForbidden());
    }

    @Test
    void lesProgrammes_nomDUnAutreEnParametre_seulLeJetonCompte() throws Exception {
        mockMvc.perform(get("/api/programmes").param("username", "bob")).andExpect(status().isOk());
        mockMvc.perform(delete("/api/programmes/1").param("username", "bob")).andExpect(status().isOk());

        verify(programmeService).getProgrammes("alice");
        verify(programmeService).deleteProgramme(1L, "alice");
    }
}
