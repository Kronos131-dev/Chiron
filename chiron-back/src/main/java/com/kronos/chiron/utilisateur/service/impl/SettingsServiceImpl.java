package com.kronos.chiron.utilisateur.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;

import com.kronos.chiron.core.configuration.AdresseSite;
import com.kronos.chiron.core.security.AdminRule;
import com.kronos.chiron.utilisateur.service.SettingsService;

import java.time.Clock;

import com.kronos.chiron.auth.service.EmailService;

import com.kronos.chiron.auth.model.PasswordResetToken;
import com.kronos.chiron.utilisateur.dto.ReposPrefsDto;
import com.kronos.chiron.utilisateur.dto.StatueDto;
import com.kronos.chiron.utilisateur.model.Pseudo;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.auth.persistence.PasswordResetTokenRepository;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionOperations;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@Service
@RequiredArgsConstructor
public class SettingsServiceImpl implements SettingsService {

    private static final Logger log = LoggerFactory.getLogger(SettingsService.class);

    private final UtilisateurRepository utilisateurRepository;
    private final PasswordResetTokenRepository tokenRepository;
    private final PasswordEncoder passwordEncoder;
    private final EmailService emailService;
    private final JwtService jwtService;
    private final TransactionOperations transactions;

    private final Clock clock;
    @Value("${chiron.frontend-url}")
    private String frontendUrl;

    @Transactional(readOnly = true)
    @Override
    public ReposPrefsDto getReposPrefs(String username) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        return new ReposPrefsDto(user.getReposDefautSecondes(), user.getReposLourdSecondes(),
                user.getReposFinSecondes());
    }

    @Transactional
    @Override
    public ReposPrefsDto updateReposPrefs(String username, ReposPrefsDto prefs) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        user.setReposDefautSecondes(prefs.defaut());
        user.setReposLourdSecondes(prefs.lourd());
        user.setReposFinSecondes(prefs.fin());
        utilisateurRepository.save(user);
        return prefs;
    }

    @Transactional(readOnly = true)
    @Override
    public StatueDto getStatue(String username) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        return new StatueDto(user.statueAffichee());
    }

    @Transactional
    @Override
    public StatueDto updateStatue(String username, StatueDto choix) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        user.setStatue(choix.statue());
        utilisateurRepository.save(user);
        return choix;
    }

    @Transactional
    @Override
    public void changePassword(String username, String currentPassword, String newPassword) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        boolean premierMotDePasse = user.getPassword() == null;
        if (!premierMotDePasse && !passwordEncoder.matches(currentPassword, user.getPassword())) {
            throw badRequest("Mot de passe actuel incorrect");
        }
        user.setPassword(passwordEncoder.encode(newPassword));
        utilisateurRepository.save(user);
    }

    @Transactional
    @Override
    public void changeEmail(String username, String newEmail) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        String email = newEmail.strip();
        if (utilisateurRepository.findAllByEmailIgnoreCase(email).stream().anyMatch(autre -> autre != user)) {
            throw conflict("Cet email est déjà utilisé");
        }
        user.setEmail(email);
        utilisateurRepository.save(user);
    }

    @Transactional
    @Override
    public void changeIdentity(String username, String prenom, String nom) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        user.setPrenom(prenom == null || prenom.isBlank() ? null : prenom.trim());
        user.setNom(nom == null || nom.isBlank() ? null : nom.trim());
        utilisateurRepository.save(user);
    }

    @Transactional
    @Override
    public String changeUsername(String username, String newUsername) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        String pseudo = Pseudo.exiger(newUsername);
        if (AdminRule.isOwnerUsername(pseudo) && !AdminRule.isAdminOrOwner(user)) {
            throw conflict("Ce pseudo est déjà pris");
        }
        utilisateurRepository.findByUsernameIgnoreCase(pseudo)
                .filter(existing -> !existing.getId().equals(user.getId()))
                .ifPresent(__ -> {
                    throw conflict("Ce pseudo est déjà pris");
                });
        user.setUsername(pseudo);
        utilisateurRepository.save(user);
        return jwtService.generateToken(user);
    }

    // WHY: les e-mails partent une fois la transaction close. Le serveur de messagerie peut mettre
    // quinze secondes à répondre, et cette adresse s'appelle sans être connecté : dix demandes
    // suffiraient à prendre toutes les connexions à la base.
    @Override
    public void forgotPassword(String email) {
        // WHY: l'appelant reçoit la même réponse que l'adresse existe ou non, pour ne pas la révéler.
        List<LienAEnvoyer> liens = transactions.execute(transaction -> utilisateurRepository
                .findAllByEmailIgnoreCase(email.strip()).stream().map(this::creerUnLien).toList());
        liens.forEach(this::envoyer);
    }

    private record LienAEnvoyer(String email, String username, String adresse) {
    }

    private LienAEnvoyer creerUnLien(Utilisateur user) {
        tokenRepository.deleteByUtilisateurAndUsedFalse(user);

        String tokenValue = UUID.randomUUID().toString();
        PasswordResetToken token = PasswordResetToken.builder()
                .token(tokenValue)
                .utilisateur(user)
                .expiresAt(LocalDateTime.now(clock).plusHours(24))
                .build();
        tokenRepository.save(token);

        // WHY: la recherche ignore la casse, donc « ı » y vaut « i ». Répondre à l'adresse saisie
        // enverrait le lien à quelqu'un d'autre : seule compte celle du compte.
        return new LienAEnvoyer(user.getEmail(), user.getUsername(),
                AdresseSite.origine(frontendUrl) + "/reset-password?token=" + tokenValue);
    }

    private void envoyer(LienAEnvoyer lien) {
        try {
            emailService.sendPasswordResetEmail(lien.email(), lien.username(), lien.adresse());
        } catch (Exception ex) {
            log.warn("Échec de l'envoi de l'email de réinitialisation pour {} : {}", lien.username(),
                    ex.getMessage());
        }
    }

    @Transactional
    @Override
    public void resetPassword(String tokenValue, String newPassword) {
        PasswordResetToken token = tokenRepository.findByToken(tokenValue)
                .orElseThrow(() -> badRequest("Lien de réinitialisation invalide"));
        if (token.getUsed()) {
            throw badRequest("Ce lien a déjà été utilisé");
        }
        if (token.getExpiresAt().isBefore(LocalDateTime.now(clock))) {
            throw badRequest("Ce lien a expiré");
        }
        Utilisateur user = token.getUtilisateur();
        user.setPassword(passwordEncoder.encode(newPassword));
        utilisateurRepository.save(user);
        token.setUsed(true);
        tokenRepository.save(token);
    }
}
