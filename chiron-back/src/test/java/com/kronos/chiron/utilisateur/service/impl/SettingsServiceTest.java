package com.kronos.chiron.utilisateur.service.impl;

import com.kronos.chiron.core.TransactionsTemoin;
import org.springframework.web.ErrorResponseException;

import org.springframework.http.HttpStatus;

import org.mockito.Spy;

import java.time.ZoneId;

import java.time.Clock;

import com.kronos.chiron.auth.service.EmailService;

import com.kronos.chiron.auth.model.PasswordResetToken;
import com.kronos.chiron.utilisateur.dto.StatueDto;
import com.kronos.chiron.utilisateur.model.Sexe;
import com.kronos.chiron.utilisateur.model.Statue;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.auth.persistence.PasswordResetTokenRepository;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.security.JwtService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;
import java.util.concurrent.atomic.AtomicBoolean;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.doAnswer;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class SettingsServiceTest {

    private static final String USERNAME = "kronos";

    @Mock
    private UtilisateurRepository utilisateurRepository;
    @Mock
    private PasswordResetTokenRepository tokenRepository;
    @Mock
    private PasswordEncoder passwordEncoder;
    @Mock
    private EmailService emailService;
    @Mock
    private JwtService jwtService;

    @Spy
    private TransactionsTemoin transactions = new TransactionsTemoin();
    @Spy
    private Clock clock = Clock.system(ZoneId.of("Europe/Paris"));

    @InjectMocks
    private SettingsServiceImpl settingsService;

    private Utilisateur user;

    @BeforeEach
    void setUp() {
        user = new Utilisateur();
        user.setId(1L);
        user.setUsername(USERNAME);
        user.setPassword("encoded-current");
        ReflectionTestUtils.setField(settingsService, "frontendUrl", "https://chiron.app");
    }

    private void givenUserExists() {
        when(utilisateurRepository.findByUsername(USERNAME)).thenReturn(Optional.of(user));
    }

    private void givenUserMissing() {
        when(utilisateurRepository.findByUsername(USERNAME)).thenReturn(Optional.empty());
    }

    @Test
    void changePassword_correctCurrentPassword_storesTheEncodedNewOne() {
        givenUserExists();
        when(passwordEncoder.matches("current", "encoded-current")).thenReturn(true);
        when(passwordEncoder.encode("nouveau")).thenReturn("encoded-nouveau");

        settingsService.changePassword(USERNAME, "current", "nouveau");

        assertThat(user.getPassword()).isEqualTo("encoded-nouveau");
        verify(utilisateurRepository).save(user);
    }

    @Test
    void changePassword_wrongCurrentPassword_isRejectedAndNothingIsSaved() {
        givenUserExists();
        when(passwordEncoder.matches("faux", "encoded-current")).thenReturn(false);

        assertThatThrownBy(() -> settingsService.changePassword(USERNAME, "faux", "nouveau"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(utilisateurRepository, never()).save(any());
    }

    @Test
    void changeEmail_unusedAddress_isStored() {
        givenUserExists();
        when(utilisateurRepository.findAllByEmailIgnoreCase("neuf@chiron.app")).thenReturn(List.of());

        settingsService.changeEmail(USERNAME, "neuf@chiron.app");

        assertThat(user.getEmail()).isEqualTo("neuf@chiron.app");
    }

    @Test
    void changeEmail_addressAlreadyTaken_isRejected() {
        givenUserExists();
        when(utilisateurRepository.findAllByEmailIgnoreCase("pris@chiron.app"))
                .thenReturn(List.of(new Utilisateur()));

        assertThatThrownBy(() -> settingsService.changeEmail(USERNAME, "pris@chiron.app"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        verify(utilisateurRepository, never()).save(any());
    }

    @Test
    void changeIdentity_trimsBothNames() {
        givenUserExists();

        settingsService.changeIdentity(USERNAME, "  Yvain  ", "  Dupont ");

        assertThat(user.getPrenom()).isEqualTo("Yvain");
        assertThat(user.getNom()).isEqualTo("Dupont");
    }

    @Test
    void changeIdentity_blankNames_areStoredAsNull() {
        givenUserExists();

        settingsService.changeIdentity(USERNAME, "   ", "");

        assertThat(user.getPrenom()).isNull();
        assertThat(user.getNom()).isNull();
    }

    @Test
    void changeIdentity_nullNames_areStoredAsNull() {
        givenUserExists();

        settingsService.changeIdentity(USERNAME, null, null);

        assertThat(user.getPrenom()).isNull();
        assertThat(user.getNom()).isNull();
    }

    @Test
    void changeUsername_availableName_isStoredAndANewTokenIsIssued() {
        givenUserExists();
        when(utilisateurRepository.findByUsernameIgnoreCase("achille")).thenReturn(Optional.empty());
        when(jwtService.generateToken(user)).thenReturn("jwt");

        assertThat(settingsService.changeUsername(USERNAME, "achille")).isEqualTo("jwt");
        assertThat(user.getUsername()).isEqualTo("achille");
    }

    @Test
    void changeUsername_nomDAdministrateur_estRefuseAUnAthlete() {
        givenUserExists();
        user.setUsername("zoe");

        assertThatThrownBy(() -> settingsService.changeUsername(USERNAME, "KRONOS"))
                .isInstanceOf(ErrorResponseException.class);
        verify(utilisateurRepository, never()).save(any());
    }

    @Test
    void changePassword_compteCreeAvecGoogle_nExigePasDAncienMotDePasse() {
        givenUserExists();
        user.setPassword(null);
        when(passwordEncoder.encode("nouveau")).thenReturn("encoded-nouveau");

        settingsService.changePassword(USERNAME, "", "nouveau");

        assertThat(user.getPassword()).isEqualTo("encoded-nouveau");
    }

    @Test
    void changeUsername_takenByAnotherUser_isRejected() {
        givenUserExists();
        Utilisateur other = new Utilisateur();
        other.setId(2L);
        when(utilisateurRepository.findByUsernameIgnoreCase("achille")).thenReturn(Optional.of(other));

        assertThatThrownBy(() -> settingsService.changeUsername(USERNAME, "achille"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.CONFLICT));
        verify(utilisateurRepository, never()).save(any());
    }

    @Test
    void changeUsername_onlyDifferingByCase_isAllowedForTheSameUser() {
        givenUserExists();
        when(utilisateurRepository.findByUsernameIgnoreCase("KRONOS")).thenReturn(Optional.of(user));
        when(jwtService.generateToken(user)).thenReturn("jwt");

        settingsService.changeUsername(USERNAME, "KRONOS");

        assertThat(user.getUsername()).isEqualTo("KRONOS");
    }

    @Test
    void forgotPassword_unknownEmail_doesNothingAndDoesNotRevealIt() {
        when(utilisateurRepository.findAllByEmailIgnoreCase("inconnu@chiron.app")).thenReturn(List.of());

        settingsService.forgotPassword("inconnu@chiron.app");

        verify(tokenRepository, never()).save(any());
        verify(emailService, never()).sendPasswordResetEmail(anyString(), anyString(), anyString());
    }

    @Test
    void forgotPassword_knownEmail_invalidatesPreviousTokensAndIssuesAFreshOne() {
        user.setEmail("yvain@chiron.app");
        when(utilisateurRepository.findAllByEmailIgnoreCase("yvain@chiron.app")).thenReturn(List.of(user));

        settingsService.forgotPassword("yvain@chiron.app");

        verify(tokenRepository).deleteByUtilisateurAndUsedFalse(user);
        ArgumentCaptor<PasswordResetToken> captor = ArgumentCaptor.forClass(PasswordResetToken.class);
        verify(tokenRepository).save(captor.capture());
        assertThat(captor.getValue().getUtilisateur()).isSameAs(user);
        assertThat(captor.getValue().getToken()).isNotBlank();
        assertThat(captor.getValue().getExpiresAt()).isAfter(LocalDateTime.now(clock).plusHours(23));
    }

    @Test
    void forgotPassword_sendsALinkBuiltOnTheFrontendUrl() {
        user.setEmail("yvain@chiron.app");
        when(utilisateurRepository.findAllByEmailIgnoreCase("yvain@chiron.app")).thenReturn(List.of(user));

        settingsService.forgotPassword("yvain@chiron.app");

        ArgumentCaptor<String> link = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetEmail(org.mockito.ArgumentMatchers.eq("yvain@chiron.app"),
                org.mockito.ArgumentMatchers.eq(user.getUsername()), link.capture());
        assertThat(link.getValue()).startsWith("https://chiron.app/reset-password?token=");
    }

    @Test
    void forgotPassword_frontendUrlPointingAtAScreen_isStrippedBackToTheOrigin() {
        ReflectionTestUtils.setField(settingsService, "frontendUrl", "https://chiron.app/chat/");
        user.setEmail("yvain@chiron.app");
        when(utilisateurRepository.findAllByEmailIgnoreCase("yvain@chiron.app")).thenReturn(List.of(user));

        settingsService.forgotPassword("yvain@chiron.app");

        ArgumentCaptor<String> link = ArgumentCaptor.forClass(String.class);
        verify(emailService).sendPasswordResetEmail(anyString(), anyString(), link.capture());
        assertThat(link.getValue()).startsWith("https://chiron.app/reset-password?token=");
    }

    @Test
    void forgotPassword_theMailServerAnswers_noTransactionIsOpen() {
        // Given
        AtomicBoolean ouvertePendantLEnvoi = new AtomicBoolean(true);
        user.setEmail("yvain@chiron.app");
        when(utilisateurRepository.findAllByEmailIgnoreCase("yvain@chiron.app")).thenReturn(List.of(user));
        doAnswer(appel -> {
            ouvertePendantLEnvoi.set(transactions.ouverte());
            return null;
        }).when(emailService).sendPasswordResetEmail(anyString(), anyString(), anyString());

        // When
        settingsService.forgotPassword("yvain@chiron.app");

        // Then
        assertThat(ouvertePendantLEnvoi).isFalse();
    }

    @Test
    void forgotPassword_emailSendingFails_theTokenIsStillPersisted() {
        user.setEmail("yvain@chiron.app");
        when(utilisateurRepository.findAllByEmailIgnoreCase("yvain@chiron.app")).thenReturn(List.of(user));
        doThrow(new RuntimeException("SMTP down"))
                .when(emailService).sendPasswordResetEmail(anyString(), anyString(), anyString());

        settingsService.forgotPassword("yvain@chiron.app");

        verify(tokenRepository).save(any(PasswordResetToken.class));
    }

    @Test
    void forgotPassword_otherCaseOrLookalike_writesToTheStoredAddressOnly() {
        user.setEmail("Mike@chiron.app");
        when(utilisateurRepository.findAllByEmailIgnoreCase("m\u0131ke@chiron.app")).thenReturn(List.of(user));

        settingsService.forgotPassword(" m\u0131ke@chiron.app ");

        verify(emailService).sendPasswordResetEmail(org.mockito.ArgumentMatchers.eq("Mike@chiron.app"),
                org.mockito.ArgumentMatchers.eq(user.getUsername()), anyString());
    }

    @Test
    void changeEmail_onlyTheCaseOfOnesOwnAddress_isAccepted() {
        givenUserExists();
        when(utilisateurRepository.findAllByEmailIgnoreCase("Yvain@chiron.app")).thenReturn(List.of(user));

        settingsService.changeEmail(USERNAME, "Yvain@chiron.app");

        assertThat(user.getEmail()).isEqualTo("Yvain@chiron.app");
    }

    @Test
    void resetPassword_validToken_setsTheNewPasswordAndBurnsTheToken() {
        PasswordResetToken token = PasswordResetToken.builder()
                .token("tok").utilisateur(user).used(false)
                .expiresAt(LocalDateTime.now(clock).plusHours(1)).build();
        when(tokenRepository.findByToken("tok")).thenReturn(Optional.of(token));
        when(passwordEncoder.encode("nouveau")).thenReturn("encoded-nouveau");

        settingsService.resetPassword("tok", "nouveau");

        assertThat(user.getPassword()).isEqualTo("encoded-nouveau");
        assertThat(token.getUsed()).isTrue();
        verify(tokenRepository).save(token);
    }

    @Test
    void resetPassword_unknownToken_isRejected() {
        when(tokenRepository.findByToken("tok")).thenReturn(Optional.empty());

        assertThatThrownBy(() -> settingsService.resetPassword("tok", "nouveau"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
    }

    @Test
    void resetPassword_tokenAlreadyUsed_isRejected() {
        PasswordResetToken token = PasswordResetToken.builder()
                .token("tok").utilisateur(user).used(true)
                .expiresAt(LocalDateTime.now(clock).plusHours(1)).build();
        when(tokenRepository.findByToken("tok")).thenReturn(Optional.of(token));

        assertThatThrownBy(() -> settingsService.resetPassword("tok", "nouveau"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(utilisateurRepository, never()).save(any());
    }

    @Test
    void resetPassword_expiredToken_isRejected() {
        PasswordResetToken token = PasswordResetToken.builder()
                .token("tok").utilisateur(user).used(false)
                .expiresAt(LocalDateTime.now(clock).minusMinutes(1)).build();
        when(tokenRepository.findByToken("tok")).thenReturn(Optional.of(token));

        assertThatThrownBy(() -> settingsService.resetPassword("tok", "nouveau"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(utilisateurRepository, never()).save(any());
    }

    @Test
    void changeUsername_adresseEmail_estRefusee() {
        givenUserExists();

        assertThatThrownBy(() -> settingsService.changeUsername(USERNAME, "achille@troie.gr"))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.BAD_REQUEST));
        verify(utilisateurRepository, never()).save(any());
    }

    @Test
    void getStatue_womanWhoNeverChose_returnsAtalante() {
        givenUserExists();
        user.setSexe(Sexe.FEMME);

        assertThat(settingsService.getStatue(USERNAME).statue()).isEqualTo(Statue.ATALANTE);
    }

    @Test
    void updateStatue_anyChoice_isStoredAndServedBack() {
        givenUserExists();

        settingsService.updateStatue(USERNAME, new StatueDto(Statue.ATALANTE));

        verify(utilisateurRepository).save(user);
        assertThat(settingsService.getStatue(USERNAME).statue()).isEqualTo(Statue.ATALANTE);
    }

    @Test
    void getStatue_unknownUser_isNotFound() {
        givenUserMissing();

        assertThatThrownBy(() -> settingsService.getStatue(USERNAME))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }
}
