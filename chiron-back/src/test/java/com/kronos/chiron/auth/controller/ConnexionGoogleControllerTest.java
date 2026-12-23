package com.kronos.chiron.auth.controller;

import com.kronos.chiron.auth.dto.RetourGoogleDto;
import com.kronos.chiron.auth.service.ConnexionGoogleService;
import com.kronos.chiron.security.JwtService;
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

import static org.hamcrest.Matchers.containsString;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.content;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.redirectedUrl;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = ConnexionGoogleController.class, excludeAutoConfiguration = {SecurityAutoConfiguration.class})
class ConnexionGoogleControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ConnexionGoogleService service;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void revenir_surLeSite_redirigeVersLEcran() throws Exception {
        when(service.revenir("c", "e", null))
                .thenReturn(new RetourGoogleDto("https://chiron.test/connexion-google?code=x", false));

        mockMvc.perform(get("/api/auth/google/callback").param("code", "c").param("state", "e"))
                .andExpect(status().isFound())
                .andExpect(redirectedUrl("https://chiron.test/connexion-google?code=x"));
    }

    @Test
    void revenir_surAndroid_offreUnBoutonDeRetour() throws Exception {
        when(service.revenir("c", "e", null))
                .thenReturn(new RetourGoogleDto("chiron://connexion-google?code=x", true));

        mockMvc.perform(get("/api/auth/google/callback").param("code", "c").param("state", "e"))
                .andExpect(status().isOk())
                .andExpect(content().string(containsString("href=\"chiron://connexion-google?code=x\"")));
    }

    @Test
    void ouvrirSession_sansVerificateur_estRefusee() throws Exception {
        mockMvc.perform(post("/api/auth/google/session").contentType(MediaType.APPLICATION_JSON)
                .content("{\"code\":\"x\"}"))
                .andExpect(status().isBadRequest());
    }
}
