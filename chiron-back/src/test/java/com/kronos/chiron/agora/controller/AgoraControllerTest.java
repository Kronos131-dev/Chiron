package com.kronos.chiron.agora.controller;

import com.kronos.chiron.utilisateur.dto.ProfileDto;
import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.utilisateur.service.ProfileService;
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

import java.util.List;

import static org.mockito.Mockito.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = AgoraController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class AgoraControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private ProfileService profileService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void getAllParticipants_litLeCompteDuJetonEtIgnoreLeNomRecu() throws Exception {
        ProfileDto profile = ProfileDto.builder().username("alice").rank("Citoyen").isPublic(true).build();
        when(profileService.getAllProfiles("alice")).thenReturn(List.of(profile));

        mockMvc.perform(get("/api/agora/participants").param("requestUsername", "kronos")
                .principal(new UsernamePasswordAuthenticationToken("alice", null)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].username").value("alice"));

        verify(profileService, never()).getAllProfiles("kronos");
    }
}
