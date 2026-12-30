package com.kronos.chiron.auth.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;

import com.kronos.chiron.auth.service.AuthenticationService;
import com.kronos.chiron.core.security.AdminRule;

import com.kronos.chiron.auth.dto.AuthenticationRequest;
import com.kronos.chiron.auth.dto.AuthenticationResponse;
import com.kronos.chiron.auth.dto.RegisterRequest;

import com.kronos.chiron.programme.service.SeanceDEssaiService;
import com.kronos.chiron.utilisateur.model.Pseudo;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class AuthenticationServiceImpl implements AuthenticationService {

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;
    private final SeanceDEssaiService seanceDEssai;

    @Transactional
    @Override
    public AuthenticationResponse register(RegisterRequest request) {
        String pseudo = Pseudo.exiger(request.username());
        String email = request.email() == null ? "" : request.email().strip();
        if (!email.contains("@")) {
            throw badRequest("Une adresse email est nécessaire pour retrouver ton compte");
        }
        // WHY: ces noms donnent les droits d'administration et la migration V3 crée déjà leurs comptes.
        // La contrainte d'unicité, sensible à la casse, laissait passer « KRONOS » à côté de « Kronos ».
        if (AdminRule.isOwnerUsername(pseudo)
                || repository.existsByUsernameIgnoreCase(pseudo)) {
            throw conflict("Ce pseudo est déjà pris");
        }
        if (repository.existsByEmailIgnoreCase(email)) {
            throw badRequest("Cet email est déjà utilisé");
        }

        var user = Utilisateur.builder()
                .username(pseudo)
                .email(email)
                .password(passwordEncoder.encode(request.password()))
                .isPublic(false)
                .role(Role.USER)
                .build();

        repository.save(user);
        seanceDEssai.offrir(user);
        var jwtToken = jwtService.generateToken(user);
        return new AuthenticationResponse(jwtToken);
    }

    @Override
    public AuthenticationResponse authenticate(AuthenticationRequest request) {
        String pseudo = pseudoDe(request.username());
        authenticationManager.authenticate(new UsernamePasswordAuthenticationToken(pseudo, request.password()));

        var user = repository.findByUsername(pseudo).orElseThrow();

        if (("kronos".equalsIgnoreCase(user.getUsername()) || "chiron".equalsIgnoreCase(user.getUsername()))
                && user.getRole() != Role.ADMIN) {
            user.setRole(Role.ADMIN);
            repository.save(user);
        }

        var jwtToken = jwtService.generateToken(user);
        return new AuthenticationResponse(jwtToken);
    }

    @Override
    public String pseudoDe(String identifiant) {
        if (identifiant == null || !identifiant.contains("@")) return identifiant;
        String email = identifiant.strip();
        return repository.findByEmail(email).or(() -> seulCompteDe(email)).map(Utilisateur::getUsername)
                .orElse(identifiant);
    }

    private Optional<Utilisateur> seulCompteDe(String email) {
        List<Utilisateur> comptes = repository.findAllByEmailIgnoreCase(email);
        return comptes.size() == 1 ? Optional.of(comptes.getFirst()) : Optional.empty();
    }
}
