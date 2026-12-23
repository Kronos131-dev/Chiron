package com.kronos.chiron.sante.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.sante.dto.SanteCarteDto;
import com.kronos.chiron.sante.service.SanteTableauService;
import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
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

import java.util.List;

import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import(JacksonAutoConfiguration.class)
@WebMvcTest(value = SanteTableauController.class, excludeAutoConfiguration = {SecurityAutoConfiguration.class})
class SanteTableauControllerTest {

    @Autowired
    private MockMvc mockMvc;

    @MockitoBean
    private SanteTableauService santeTableauService;
    @MockitoBean
    private AuthenticatedUserService authenticatedUserService;
    @MockitoBean
    private JwtService jwtService;
    @MockitoBean
    private UserDetailsService userDetailsService;

    @Test
    void enregistrerDisposition_validBody_savesForAuthenticatedUser() throws Exception {
        Utilisateur user = Utilisateur.builder().id(1L).username("athlete").build();
        List<SanteCarteDto> cartes = List.of(new SanteCarteDto("vfc", true, false));
        when(authenticatedUserService.getAuthenticatedUser()).thenReturn(user);
        when(santeTableauService.enregistrerDisposition(user, cartes)).thenReturn(cartes);

        mockMvc.perform(put("/api/sante/disposition").contentType(MediaType.APPLICATION_JSON)
                .content("[{\"cle\":\"vfc\",\"large\":true,\"visible\":false}]"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].cle").value("vfc"))
                .andExpect(jsonPath("$[0].large").value(true))
                .andExpect(jsonPath("$[0].visible").value(false));
    }
}
