package com.kronos.chiron.utilisateur.controller;

import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.utilisateur.dto.StatueDto;
import com.kronos.chiron.utilisateur.model.Statue;
import com.kronos.chiron.utilisateur.service.SettingsService;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.jackson.autoconfigure.JacksonAutoConfiguration;
import org.springframework.boot.security.autoconfigure.SecurityAutoConfiguration;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.User;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.security.web.method.annotation.AuthenticationPrincipalArgumentResolver;
import org.springframework.web.method.support.HandlerMethodArgumentResolver;
import org.springframework.web.servlet.config.annotation.WebMvcConfigurer;

import java.util.List;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import({JacksonAutoConfiguration.class, SettingsControllerTest.PrincipalResolverConfig.class})
@WebMvcTest(value = SettingsController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class SettingsControllerTest {

    /**
     * Le slice exclut la configuration de sécurité, ce qui retire aussi le résolveur de
     * {@code @AuthenticationPrincipal}. SettingsController lit le principal ainsi ; sans ce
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

    @MockitoBean
    private SettingsService settingsService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @BeforeEach
    void connecterLAthlete() {
        UserDetails athlete = User.withUsername("athlete").password("secret").roles("USER").build();
        SecurityContextHolder.getContext().setAuthentication(
                new UsernamePasswordAuthenticationToken(athlete, null, athlete.getAuthorities()));
    }

    @AfterEach
    void deconnecterLAthlete() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void getStatue_connectedAthlete_returnsTheirStatue() throws Exception {
        when(settingsService.getStatue("athlete")).thenReturn(new StatueDto(Statue.ATALANTE));

        mockMvc.perform(get("/api/settings/statue"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statue").value("ATALANTE"));
    }

    @Test
    void updateStatue_knownStatue_isStoredForTheConnectedAthlete() throws Exception {
        StatueDto choix = new StatueDto(Statue.ACHILLE);
        when(settingsService.updateStatue("athlete", choix)).thenReturn(choix);

        mockMvc.perform(put("/api/settings/statue").contentType(MediaType.APPLICATION_JSON)
                .content("{\"statue\":\"ACHILLE\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.statue").value("ACHILLE"));
    }

    @Test
    void updateStatue_missingStatue_isRefused() throws Exception {
        mockMvc.perform(put("/api/settings/statue").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isBadRequest());
    }
}
