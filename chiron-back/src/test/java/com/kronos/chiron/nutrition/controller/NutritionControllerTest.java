package com.kronos.chiron.nutrition.controller;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.NoterPrevusRequest;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.AnalyseRepasService;
import com.kronos.chiron.nutrition.service.ImportOlympusService;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import com.kronos.chiron.nutrition.service.OracleService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.nutrition.service.RecetteService;
import com.kronos.chiron.nutrition.service.SemaineTypeService;
import com.kronos.chiron.security.JwtService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.provider.ValueSource;
import org.junit.jupiter.params.ParameterizedTest;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.dto.OracleRequest;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = NutritionController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class NutritionControllerTest {

    @TestConfiguration
    static class UtilisateurConnecte implements WebMvcConfigurer {
        @Override
        public void addArgumentResolvers(List<HandlerMethodArgumentResolver> resolvers) {
            resolvers.add(new AuthenticationPrincipalArgumentResolver());
        }
    }

    @Autowired
    private MockMvc mockMvc;
    @MockitoBean
    private JournalAlimentaireService journal;
    @MockitoBean
    private AlimentService aliments;
    @MockitoBean
    private RecetteService recettes;
    @MockitoBean
    private SemaineTypeService semaineType;
    @MockitoBean
    private ObjectifNutritionService objectifs;
    @MockitoBean
    private PeseeService pesees;
    @MockitoBean
    private ImportOlympusService importOlympus;
    @MockitoBean
    private AnalyseRepasService analyseRepas;
    @MockitoBean
    private OracleService oracle;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void setUp() {
        UserDetails danae = User.withUsername("danae").password("x").authorities("ROLE_USER").build();
        SecurityContextHolder.getContext()
                .setAuthentication(new UsernamePasswordAuthenticationToken(danae, null, danae.getAuthorities()));
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void ajouter_completeMeal_returnsWhatCanBeUndone() throws Exception {
        when(journal.ajouter(eq("danae"), any())).thenReturn(new AjoutDto(null, List.of(4L, 5L)));

        mockMvc.perform(post("/api/nutrition/consommations").contentType(MediaType.APPLICATION_JSON)
                .content("{\"cle\":\"a1\",\"jour\":\"2026-12-23\",\"moment\":\"DEJEUNER\",\"lignes\":"
                        + "[{\"alimentId\":248,\"quantiteG\":80,\"unite\":\"G\",\"quantite\":80}]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ajoutees[1]").value(5));
    }

    @Test
    void ajouter_withoutKey_isRefused() throws Exception {
        mockMvc.perform(post("/api/nutrition/consommations").contentType(MediaType.APPLICATION_JSON)
                .content("{\"jour\":\"2026-12-23\",\"moment\":\"DEJEUNER\",\"lignes\":[]}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(journal);
    }

    @Test
    void noterLesPrevus_selectedMeals_areNotedForTheCaller() throws Exception {
        LocalDate jour = LocalDate.of(2026, 12, 23);
        when(journal.noterLesPrevus("danae", jour, new NoterPrevusRequest("p1", List.of(3L, 7L))))
                .thenReturn(new AjoutDto(null, List.of(4L, 5L)));

        mockMvc.perform(post("/api/nutrition/journees/2026-12-23/prevus").contentType(MediaType.APPLICATION_JSON)
                .content("{\"cle\":\"p1\",\"repasPrevuIds\":[3,7]}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.ajoutees[1]").value(5));
    }

    @ParameterizedTest
    @ValueSource(strings = {"{\"cle\":\"p1\",\"repasPrevuIds\":[]}", "{\"cle\":\"p1\",\"repasPrevuIds\":[null]}",
            "{\"repasPrevuIds\":[3]}"})
    void noterLesPrevus_incompleteRequest_isRefused(String demande) throws Exception {
        mockMvc.perform(post("/api/nutrition/journees/2026-12-23/prevus").contentType(MediaType.APPLICATION_JSON)
                .content(demande))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(journal);
    }

    @Test
    void analyser_photoThatIsNotAnImage_isRefused() throws Exception {
        mockMvc.perform(post("/api/nutrition/analyse").contentType(MediaType.APPLICATION_JSON)
                .content("{\"photo\":\"https://exemple.test/a.jpg\"}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(analyseRepas);
    }

    @Test
    void oracle_textAndPhotos_areAnalysedForTheCaller() throws Exception {
        mockMvc.perform(post("/api/nutrition/oracle").contentType(MediaType.APPLICATION_JSON).content("""
                {"cle": "c1", "jour": "2026-12-23", "moment": "DINER", "texte": "riz",
                "photos": ["data:image/jpeg;base64,AA"], "remplace": [4]}
                """)).andExpect(status().isOk());

        verify(oracle).noter("danae", new OracleRequest("c1", LocalDate.of(2026, 12, 23), MomentRepas.DINER, "riz",
                List.of("data:image/jpeg;base64,AA"), List.of(4L), null));
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "{\"jour\": \"2026-12-23\", \"moment\": \"DINER\", \"texte\": \"riz\"}",
            "{\"cle\": \"c1\", \"jour\": \"2026-12-23\", \"moment\": \"DINER\", \"photos\": [\"https://exemple.test/a.jpg\"]}",
            "{\"cle\": \"c1\", \"jour\": \"2026-12-23\", \"moment\": \"DINER\", \"photos\": [\"data:image/png;base64,AA\", \"data:image/png;base64,AA\", \"data:image/png;base64,AA\", \"data:image/png;base64,AA\"]}"})
    void oracle_withoutKeyOrWithBadPhotos_isRefused(String corps) throws Exception {
        mockMvc.perform(post("/api/nutrition/oracle").contentType(MediaType.APPLICATION_JSON).content(corps))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(oracle);
    }

    @Test
    void oracleDejaNote_unknownKey_answersWithoutContent() throws Exception {
        when(oracle.dejaNote("danae", "c1")).thenReturn(Optional.empty());

        mockMvc.perform(get("/api/nutrition/oracle/c1")).andExpect(status().isNoContent());

        verify(oracle).dejaNote("danae", "c1");
    }

    @Test
    void retirer_severalLines_goesThroughTheDay() throws Exception {
        mockMvc.perform(delete("/api/nutrition/journees/2026-12-23/consommations").param("ids", "4", "5"))
                .andExpect(status().isOk());

        verify(journal).supprimer("danae", LocalDate.of(2026, 12, 23), List.of(4L, 5L));
    }
}
