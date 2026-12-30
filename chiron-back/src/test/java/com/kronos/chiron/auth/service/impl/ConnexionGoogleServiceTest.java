package com.kronos.chiron.auth.service.impl;

import com.kronos.chiron.auth.client.GoogleClient;
import com.kronos.chiron.auth.client.IdentiteGoogle;
import com.kronos.chiron.auth.dto.AuthenticationRequest;
import com.kronos.chiron.auth.dto.AuthenticationResponse;
import com.kronos.chiron.auth.dto.DepartGoogleRequest;
import com.kronos.chiron.auth.dto.InscriptionGoogleRequest;
import com.kronos.chiron.auth.dto.PreuveGoogleRequest;
import com.kronos.chiron.auth.dto.RattachementGoogleRequest;
import com.kronos.chiron.auth.dto.RetourGoogleDto;
import com.kronos.chiron.auth.dto.SessionGoogleDto;
import com.kronos.chiron.auth.service.AuthenticationService;
import com.kronos.chiron.auth.service.RegistreGoogle;
import com.kronos.chiron.auth.service.SecretUrl;
import com.kronos.chiron.core.exceptions.ErrorFactory;
import com.kronos.chiron.programme.service.SeanceDEssaiService;
import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.assertj.core.api.ThrowableAssert.ThrowingCallable;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.BadCredentialsException;
import org.springframework.test.util.ReflectionTestUtils;
import org.springframework.web.ErrorResponseException;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class ConnexionGoogleServiceTest {

    private static final String VERIFICATEUR = "verificateur-du-telephone";
    private static final Instant MAINTENANT = Instant.parse("2026-12-23T12:00:00Z");
    private static final IdentiteGoogle ZOE = new IdentiteGoogle("42", "zoe@test.fr", true, "Zoé", "Martin");

    @Mock
    private GoogleClient google;
    @Mock
    private UtilisateurRepository utilisateurs;
    @Mock
    private AuthenticationService authentification;
    @Mock
    private JwtService jwtService;
    @Mock
    private SeanceDEssaiService seanceDEssai;
    @Mock
    private Clock clock;

    private ConnexionGoogleServiceImpl service;

    @BeforeEach
    void setUp() {
        when(clock.instant()).thenReturn(MAINTENANT);
        when(google.adresseDeConnexion(anyString(), anyString())).thenAnswer(appel -> appel.getArgument(0));
        when(google.identifier(eq("code-google"), anyString())).thenReturn(ZOE);
        when(jwtService.generateToken(any())).thenReturn("jwt");
        when(authentification.pseudoDe(anyString())).thenAnswer(appel -> appel.getArgument(0));
        when(utilisateurs.save(any())).thenAnswer(appel -> appel.getArgument(0));
        service = new ConnexionGoogleServiceImpl(google, new RegistreGoogle(clock), utilisateurs, authentification,
                jwtService, seanceDEssai);
        ReflectionTestUtils.setField(service, "frontendUrl", "https://chiron.test");
    }

    private String partir(boolean natif) {
        return service.partir(new DepartGoogleRequest(SecretUrl.defi(VERIFICATEUR), natif)).adresse();
    }

    private PreuveGoogleRequest preuve() {
        String adresse = service.revenir("code-google", partir(false), null).adresse();
        assertThat(adresse).startsWith("https://chiron.test/connexion-google?code=");
        return new PreuveGoogleRequest(adresse.split("code=")[1], VERIFICATEUR);
    }

    private Utilisateur compte(String motDePasse) {
        Utilisateur compte = Utilisateur.builder().id(7L).username("zoe").password(motDePasse).build();
        when(utilisateurs.findByUsername("zoe")).thenReturn(Optional.of(compte));
        return compte;
    }

    private static void refuse(HttpStatus statut, ThrowingCallable appel) {
        assertThatThrownBy(appel).isInstanceOfSatisfying(ErrorResponseException.class,
                e -> assertThat(e.getStatusCode()).isEqualTo(statut));
    }

    @Test
    void ouvrirSession_compteLie_connecteUneSeuleFois() {
        // Given
        when(utilisateurs.findByGoogleId("42")).thenReturn(Optional.of(new Utilisateur()));
        PreuveGoogleRequest preuve = preuve();

        // When / Then
        assertThat(service.ouvrirSession(preuve)).isEqualTo(SessionGoogleDto.ouverte("jwt"));
        refuse(HttpStatus.BAD_REQUEST, () -> service.ouvrirSession(preuve));
    }

    @Test
    void ouvrirSession_autreAppareil_estRefusee() {
        when(utilisateurs.findByGoogleId("42")).thenReturn(Optional.of(new Utilisateur()));
        String code = preuve().code();

        refuse(HttpStatus.BAD_REQUEST,
                () -> service.ouvrirSession(new PreuveGoogleRequest(code, "verificateur-du-pirate")));
    }

    @Test
    void ouvrirSession_tropTard_estRefusee() {
        PreuveGoogleRequest preuve = preuve();
        when(clock.instant()).thenReturn(MAINTENANT.plus(Duration.ofMinutes(16)));

        refuse(HttpStatus.BAD_REQUEST, () -> service.ouvrirSession(preuve));
    }

    @Test
    void ouvrirSession_emailDejaUtilise_neConnecteJamaisDOffice() {
        when(utilisateurs.findAllByEmailIgnoreCase("zoe@test.fr"))
                .thenReturn(List.of(Utilisateur.builder().username("ZoeLift").build()));

        SessionGoogleDto session = service.ouvrirSession(preuve());

        assertThat(session.token()).isNull();
        assertThat(session.inscription().compteExistant()).isTrue();
        assertThat(session.inscription().pseudoExistant()).isEqualTo("ZoeLift");
    }

    @Test
    void ouvrirSession_prenomPris_proposeUnNomLibre() {
        when(utilisateurs.existsByUsernameIgnoreCase("Zoé")).thenReturn(true);

        assertThat(service.ouvrirSession(preuve()).inscription().pseudoPropose()).isEqualTo("Zoé2");
    }

    @Test
    void revenir_etatInconnuOuTropVieux_estExpire() {
        String etat = partir(false);
        when(clock.instant()).thenReturn(MAINTENANT.plus(Duration.ofMinutes(16)));

        assertThat(service.revenir("code-google", etat, null).adresse()).endsWith("?erreur=expiree");
        assertThat(service.revenir("code-google", "inconnu", null).adresse()).endsWith("?erreur=expiree");
        assertThat(service.revenir("code-google", null, null).adresse()).endsWith("?erreur=expiree");
    }

    @Test
    void revenir_memeRetourOuvertDeuxFois_rendLaMemeReponseSansRedemanderAGoogle() {
        // Given
        String etat = partir(true);

        // When
        RetourGoogleDto premier = service.revenir("code-google", etat, null);
        RetourGoogleDto second = service.revenir("code-google", etat, null);

        // Then
        assertThat(premier.adresse()).startsWith("chiron://connexion-google?code=");
        assertThat(second).isEqualTo(premier);
        verify(google).identifier(eq("code-google"), anyString());
    }

    @Test
    void revenir_deuxRetoursEnMemeTemps_attendLaReponseDuPremier() throws Exception {
        // Given
        String etat = partir(true);
        CountDownLatch chezGoogle = new CountDownLatch(1);
        CountDownLatch googleRepond = new CountDownLatch(1);
        when(google.identifier(eq("code-google"), anyString())).thenAnswer(appel -> {
            chezGoogle.countDown();
            googleRepond.await(5, TimeUnit.SECONDS);
            return ZOE;
        });

        try (ExecutorService navigateurs = Executors.newFixedThreadPool(2)) {
            // When
            Future<RetourGoogleDto> premier = navigateurs.submit(() -> service.revenir("code-google", etat, null));
            assertThat(chezGoogle.await(5, TimeUnit.SECONDS)).isTrue();
            Future<RetourGoogleDto> second = navigateurs.submit(() -> service.revenir("code-google", etat, null));
            googleRepond.countDown();

            // Then
            assertThat(second.get(5, TimeUnit.SECONDS)).isEqualTo(premier.get(5, TimeUnit.SECONDS));
        }
        verify(google).identifier(eq("code-google"), anyString());
    }

    @Test
    void revenir_refusSurAndroid_rouvreLApplication() {
        var retour = service.revenir(null, partir(true), "access_denied");

        assertThat(retour.natif()).isTrue();
        assertThat(retour.adresse()).isEqualTo("chiron://connexion-google?erreur=refus");
    }

    @Test
    void revenir_googleEnPanne_ramenerAvecUneErreur() {
        when(google.identifier(anyString(), anyString())).thenThrow(ErrorFactory.serviceUnavailable("panne"));

        assertThat(service.revenir("code-google", partir(false), null).adresse()).endsWith("?erreur=echec");
    }

    @Test
    void inscrire_nomLibre_creeUnCompteLieEtSansMotDePasse() {
        service.inscrire(new InscriptionGoogleRequest(preuve(), " Zoé "));

        ArgumentCaptor<Utilisateur> cree = ArgumentCaptor.forClass(Utilisateur.class);
        verify(utilisateurs).save(cree.capture());
        verify(seanceDEssai).offrir(cree.getValue());
        assertThat(cree.getValue().getUsername()).isEqualTo("Zoé");
        assertThat(cree.getValue().getGoogleId()).isEqualTo("42");
        assertThat(cree.getValue().getPassword()).isNull();
        assertThat(cree.getValue().getRole()).isEqualTo(Role.USER);
    }

    @Test
    void inscrire_nomPrisPuisLibre_laisseReessayer() {
        PreuveGoogleRequest preuve = preuve();
        when(utilisateurs.existsByUsernameIgnoreCase("zoe")).thenReturn(true);

        refuse(HttpStatus.CONFLICT, () -> service.inscrire(new InscriptionGoogleRequest(preuve, "zoe")));
        refuse(HttpStatus.CONFLICT, () -> service.inscrire(new InscriptionGoogleRequest(preuve, "KRONOS")));

        assertThat(service.inscrire(new InscriptionGoogleRequest(preuve, "zoe2")).token()).isEqualTo("jwt");
    }

    @Test
    void rattacher_bonMotDePasse_lieEtConnecte() {
        Utilisateur compte = compte("hash");
        when(authentification.authenticate(new AuthenticationRequest("zoe", "secret")))
                .thenReturn(new AuthenticationResponse("jwt-zoe"));

        assertThat(service.rattacher(new RattachementGoogleRequest(preuve(), "zoe", "secret")).token())
                .isEqualTo("jwt-zoe");
        assertThat(compte.getGoogleId()).isEqualTo("42");
    }

    @Test
    void rattacher_mauvaisMotDePasse_neLieRien() {
        Utilisateur compte = compte("hash");
        when(authentification.authenticate(any())).thenThrow(new BadCredentialsException("non"));

        assertThatThrownBy(() -> service.rattacher(new RattachementGoogleRequest(preuve(), "zoe", "faux")))
                .isInstanceOf(BadCredentialsException.class);
        assertThat(compte.getGoogleId()).isNull();
    }

    @Test
    void lier_googleDejaPrisParUnAutre_estRefuse() {
        Utilisateur compte = compte("hash");
        when(utilisateurs.findByGoogleId("42")).thenReturn(Optional.of(new Utilisateur()));

        refuse(HttpStatus.CONFLICT, () -> service.lier("zoe", preuve()));
        assertThat(compte.getGoogleId()).isNull();
    }

    @Test
    void delier_sansMotDePasse_estRefuse() {
        compte(null).setGoogleId("42");

        refuse(HttpStatus.CONFLICT, () -> service.delier("zoe"));
        verify(utilisateurs, never()).save(any());
    }

    @Test
    void delier_avecMotDePasse_retireLeLien() {
        Utilisateur compte = compte("hash");
        compte.setGoogleId("42");

        service.delier("zoe");

        assertThat(compte.getGoogleId()).isNull();
    }

    @Test
    void ouvrirSession_sansPrenom_neProposeRienQuiVienneDeLEmail() {
        when(google.identifier(eq("code-google"), anyString()))
                .thenReturn(new IdentiteGoogle("42", "zoe.martin@test.fr", true, null, null));

        assertThat(service.ouvrirSession(preuve()).inscription().pseudoPropose()).isEqualTo("Athlete");
    }

    @Test
    void inscrire_pseudoEmail_estRefuse() {
        PreuveGoogleRequest preuve = preuve();

        refuse(HttpStatus.BAD_REQUEST,
                () -> service.inscrire(new InscriptionGoogleRequest(preuve, "zoe@test.fr")));
        verify(utilisateurs, never()).save(any());
    }

    @Test
    void rattacher_avecLEmail_lieLeCompteDeCetteAdresse() {
        Utilisateur compte = compte("hash");
        when(authentification.pseudoDe("zoe@test.fr")).thenReturn("zoe");
        when(authentification.authenticate(any())).thenReturn(new AuthenticationResponse("jwt-zoe"));

        service.rattacher(new RattachementGoogleRequest(preuve(), "zoe@test.fr", "secret"));

        assertThat(compte.getGoogleId()).isEqualTo("42");
    }
}
