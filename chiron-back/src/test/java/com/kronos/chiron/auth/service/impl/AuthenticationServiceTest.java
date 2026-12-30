package com.kronos.chiron.auth.service.impl;

import com.kronos.chiron.auth.dto.AuthenticationRequest;
import com.kronos.chiron.auth.dto.AuthenticationResponse;
import com.kronos.chiron.auth.dto.RegisterRequest;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.programme.service.SeanceDEssaiService;
import com.kronos.chiron.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.NullSource;
import org.junit.jupiter.params.provider.ValueSource;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.ErrorResponseException;

import java.util.List;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class AuthenticationServiceTest {

    @Mock
    private UtilisateurRepository repository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private JwtService jwtService;
    @Mock
    private AuthenticationManager authenticationManager;
    @Mock
    private SeanceDEssaiService seanceDEssai;

    @InjectMocks
    private AuthenticationServiceImpl authenticationService;

    @BeforeEach
    void setUp() {
        when(passwordEncoder.encode(any())).thenReturn("encoded-password");
        when(jwtService.generateToken(any())).thenReturn("fake-token");
    }

    @Test
    void register_normalUser_assignsUserRole() {
        RegisterRequest request = new RegisterRequest("alice", "alice@test.com", "pass");

        authenticationService.register(request);

        verify(repository).save(argThat(user -> user.getRole() == Role.USER && user.getUsername().equals("alice")));
        verify(seanceDEssai).offrir(argThat(user -> user.getUsername().equals("alice")));
    }

    @ParameterizedTest
    @ValueSource(strings = {"kronos", "Chiron", "KRONOS"})
    void register_nomDAdministrateur_estRefuse(String nom) {
        assertThatThrownBy(() -> authenticationService.register(new RegisterRequest(nom, "k@test.com", "pass")))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));

        verify(repository, never()).save(any());
    }

    @Test
    void register_nomDejaPrisAUneMajusculePres_estRefuse() {
        when(repository.existsByUsernameIgnoreCase("ALICE")).thenReturn(true);

        assertThatThrownBy(() -> authenticationService.register(new RegisterRequest("ALICE", "a@test.com", "pass")))
                .isInstanceOf(ErrorResponseException.class);

        verify(repository, never()).save(any());
    }

    @Test
    void register_returnsToken() {
        RegisterRequest request = new RegisterRequest("bob", "bob@test.com", "pass");

        AuthenticationResponse response = authenticationService.register(request);

        assertThat(response.token()).isEqualTo("fake-token");
    }

    @Test
    void register_encodesPassword() {
        RegisterRequest request = new RegisterRequest("carol", "carol@test.com", "plaintext");

        authenticationService.register(request);

        verify(passwordEncoder).encode("plaintext");
        verify(repository).save(argThat(user -> user.getPassword().equals("encoded-password")));
    }

    @Test
    void authenticate_validCredentials_returnsToken() {
        Utilisateur user = Utilisateur.builder()
                .username("dave")
                .role(Role.USER)
                .build();
        when(repository.findByUsername("dave")).thenReturn(Optional.of(user));

        AuthenticationResponse response = authenticationService.authenticate(
                new AuthenticationRequest("dave", "pass"));

        assertThat(response.token()).isEqualTo("fake-token");
        verify(authenticationManager).authenticate(any(UsernamePasswordAuthenticationToken.class));
    }

    @Test
    void authenticate_kronosWithoutAdminRole_upgradesRole() {
        Utilisateur user = Utilisateur.builder()
                .username("kronos")
                .role(Role.USER)
                .build();
        when(repository.findByUsername("kronos")).thenReturn(Optional.of(user));

        authenticationService.authenticate(new AuthenticationRequest("kronos", "pass"));

        assertThat(user.getRole()).isEqualTo(Role.ADMIN);
        verify(repository).save(user);
    }

    @Test
    void authenticate_alreadyAdmin_doesNotCallSave() {
        Utilisateur user = Utilisateur.builder()
                .username("normaluser")
                .role(Role.USER)
                .build();
        when(repository.findByUsername("normaluser")).thenReturn(Optional.of(user));

        authenticationService.authenticate(new AuthenticationRequest("normaluser", "pass"));

        verify(repository, never()).save(any());
    }

    @ParameterizedTest
    @ValueSource(strings = {"alice@test.com", "@alice", " ", ""})
    void register_pseudoVideOuEmail_estRefuse(String pseudo) {
        assertThatThrownBy(() -> authenticationService.register(new RegisterRequest(pseudo, "a@test.com", "pass")))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));

        verify(repository, never()).save(any());
    }

    @ParameterizedTest
    @NullSource
    @ValueSource(strings = {"  ", "alice"})
    void register_sansEmail_estRefuse(String email) {
        assertThatThrownBy(() -> authenticationService.register(new RegisterRequest("alice", email, "pass")))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));

        verify(repository, never()).save(any());
    }

    @Test
    void register_emailDejaPris_estRefuse() {
        when(repository.existsByEmailIgnoreCase("alice@test.com")).thenReturn(true);

        assertThatThrownBy(
                () -> authenticationService.register(new RegisterRequest("alice", "alice@test.com", "pass")))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));

        verify(repository, never()).save(any());
    }

    @Test
    void authenticate_avecLEmail_ouvreLeCompteDeCetteAdresse() {
        Utilisateur user = Utilisateur.builder().username("Athlete7").role(Role.USER).build();
        when(repository.findAllByEmailIgnoreCase("Dave@test.com")).thenReturn(List.of(user));
        when(repository.findByUsername("Athlete7")).thenReturn(Optional.of(user));

        assertThat(authenticationService.authenticate(new AuthenticationRequest("Dave@test.com ", "pass")).token())
                .isEqualTo("fake-token");
        verify(authenticationManager).authenticate(new UsernamePasswordAuthenticationToken("Athlete7", "pass"));
    }

    @Test
    void pseudoDe_emailPartageParDeuxComptes_neChoisitPas() {
        when(repository.findAllByEmailIgnoreCase("dave@test.com"))
                .thenReturn(List.of(new Utilisateur(), new Utilisateur()));

        assertThat(authenticationService.pseudoDe("dave@test.com")).isEqualTo("dave@test.com");
    }
}
