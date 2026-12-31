package com.kronos.chiron.utilisateur.controller;

import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.programme.service.SeanceDeCourseService;
import com.kronos.chiron.utilisateur.model.Pratique;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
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
import java.util.Optional;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@Import({JacksonAutoConfiguration.class, ProfileSetupControllerTest.PrincipalResolverConfig.class})
@WebMvcTest(value = ProfileSetupController.class, excludeAutoConfiguration = SecurityAutoConfiguration.class)
class ProfileSetupControllerTest {

    /**
     * Le slice exclut la configuration de sécurité, ce qui retire aussi le résolveur de
     * {@code @AuthenticationPrincipal}. ProfileSetupController lit le principal ainsi ; sans ce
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
    private UtilisateurRepository utilisateurs;
    @MockitoBean
    private SeanceDeCourseService seanceDeCourse;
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

    private Utilisateur athlete(Pratique pratique) {
        Utilisateur athlete = Utilisateur.builder().id(7L).username("athlete").pratique(pratique).build();
        when(utilisateurs.findByUsername("athlete")).thenReturn(Optional.of(athlete));
        return athlete;
    }

    private void enregistrer(String profil, String pratiqueAttendue) throws Exception {
        mockMvc.perform(put("/api/profile-setup").contentType(MediaType.APPLICATION_JSON).content(profil))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.isOnboarded").value(true))
                .andExpect(jsonPath("$.pratique").value(pratiqueAttendue));
    }

    @Test
    void saveSetup_nouveauCoureur_recoitSaSeance() throws Exception {
        Utilisateur athlete = athlete(null);

        enregistrer("{\"pratique\":\"COURSE\"}", "COURSE");

        verify(seanceDeCourse).offrir(athlete);
    }

    @Test
    void saveSetup_dejaCoureur_neLaRecoitPasDeuxFois() throws Exception {
        Utilisateur athlete = athlete(Pratique.COURSE);

        enregistrer("{\"pratique\":\"COURSE\"}", "COURSE");

        verify(seanceDeCourse, never()).offrir(athlete);
    }

    @Test
    void saveSetup_ancienneApplicationSansPratique_gardeCelleDuCompte() throws Exception {
        Utilisateur athlete = athlete(Pratique.COURSE);

        enregistrer("{\"poidsCorps\":70}", "COURSE");

        assertThat(athlete.getPratique()).isEqualTo(Pratique.COURSE);
        verify(seanceDeCourse, never()).offrir(athlete);
    }
}
