package com.kronos.chiron.security;

import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.AfterEach;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.dao.DataAccessResourceFailureException;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JwtAuthenticationFilterTest {

    @Mock
    private JwtService jetons;
    @Mock
    private UserDetailsService comptes;

    private final MockHttpServletRequest demande = new MockHttpServletRequest("GET", "/api/programmes");
    private final MockHttpServletResponse reponse = new MockHttpServletResponse();
    private final MockFilterChain suite = new MockFilterChain();

    @BeforeEach
    void setUp() {
        demande.addHeader("Authorization", "Bearer jeton");
        when(jetons.extractUsername("jeton")).thenReturn("athlete");
    }

    @AfterEach
    void tearDown() {
        SecurityContextHolder.clearContext();
    }

    @Test
    void filter_validToken_authenticatesAndContinues() throws Exception {
        Utilisateur athlete = Utilisateur.builder().username("athlete").build();
        when(comptes.loadUserByUsername("athlete")).thenReturn(athlete);
        when(jetons.isTokenValid("jeton", athlete)).thenReturn(true);

        new JwtAuthenticationFilter(jetons, comptes).doFilter(demande, reponse, suite);

        assertThat(SecurityContextHolder.getContext().getAuthentication().getName()).isEqualTo("athlete");
        assertThat(suite.getRequest()).isNotNull();
    }

    @Test
    void filter_databaseUnavailable_answersUnavailableRatherThanForbidden() throws Exception {
        when(comptes.loadUserByUsername("athlete")).thenThrow(new DataAccessResourceFailureException("saturée"));

        new JwtAuthenticationFilter(jetons, comptes).doFilter(demande, reponse, suite);

        assertThat(reponse.getStatus()).isEqualTo(503);
        assertThat(suite.getRequest()).isNull();
    }

    @Test
    void filter_deletedOrRenamedAccount_asksToSignInAgain() throws Exception {
        when(comptes.loadUserByUsername("athlete")).thenThrow(new UsernameNotFoundException("parti"));

        new JwtAuthenticationFilter(jetons, comptes).doFilter(demande, reponse, suite);

        assertThat(reponse.getStatus()).isEqualTo(401);
        assertThat(suite.getRequest()).isNull();
    }

    @Test
    void filter_deletedAccountOnSignIn_continuesWithoutIdentity() throws Exception {
        demande.setRequestURI("/api/auth/authenticate");
        when(comptes.loadUserByUsername("athlete")).thenThrow(new UsernameNotFoundException("parti"));

        new JwtAuthenticationFilter(jetons, comptes).doFilter(demande, reponse, suite);

        assertThat(SecurityContextHolder.getContext().getAuthentication()).isNull();
        assertThat(suite.getRequest()).isNotNull();
    }
}
