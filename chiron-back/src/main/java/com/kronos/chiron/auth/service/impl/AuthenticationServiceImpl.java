package com.kronos.chiron.auth.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;

import com.kronos.chiron.auth.service.AuthenticationService;
import com.kronos.chiron.core.security.AdminRule;

import com.kronos.chiron.auth.dto.AuthenticationRequest;
import com.kronos.chiron.auth.dto.AuthenticationResponse;
import com.kronos.chiron.auth.dto.RegisterRequest;

import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.security.JwtService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;

@Service
@RequiredArgsConstructor
public class AuthenticationServiceImpl implements AuthenticationService {

    private final UtilisateurRepository repository;
    private final PasswordEncoder passwordEncoder;
    private final JwtService jwtService;
    private final AuthenticationManager authenticationManager;

    @Override
    public AuthenticationResponse register(RegisterRequest request) {
        // WHY: ces noms donnent les droits d'administration et la migration V3 crée déjà leurs comptes.
        // La contrainte d'unicité, sensible à la casse, laissait passer « KRONOS » à côté de « Kronos ».
        if (AdminRule.isOwnerUsername(request.username())
                || repository.existsByUsernameIgnoreCase(request.username())) {
            throw conflict("Ce pseudo est déjà pris");
        }

        var user = Utilisateur.builder()
                .username(request.username())
                .email(request.email())
                .password(passwordEncoder.encode(request.password()))
                .isPublic(false)
                .role(Role.USER)
                .build();

        repository.save(user);
        var jwtToken = jwtService.generateToken(user);
        return new AuthenticationResponse(jwtToken);
    }

    @Override
    public AuthenticationResponse authenticate(AuthenticationRequest request) {
        authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(request.username(), request.password()));

        var user = repository.findByUsername(request.username()).orElseThrow();

        if (("kronos".equalsIgnoreCase(user.getUsername()) || "chiron".equalsIgnoreCase(user.getUsername()))
                && user.getRole() != Role.ADMIN) {
            user.setRole(Role.ADMIN);
            repository.save(user);
        }

        var jwtToken = jwtService.generateToken(user);
        return new AuthenticationResponse(jwtToken);
    }
}
