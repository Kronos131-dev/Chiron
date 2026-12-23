package com.kronos.chiron.sante.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.sante.dto.SanteCarteDto;
import com.kronos.chiron.sante.dto.SantePreparationJourDto;
import com.kronos.chiron.sante.service.SanteTableauService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sante")
@RequiredArgsConstructor
public class SanteTableauController {

    private final SanteTableauService santeTableauService;
    private final AuthenticatedUserService authenticatedUserService;

    @GetMapping("/disposition")
    public ResponseEntity<List<SanteCarteDto>> disposition() {
        Utilisateur user = authenticatedUserService.getAuthenticatedUser();
        return ResponseEntity.ok(santeTableauService.getDisposition(user));
    }

    @PutMapping("/disposition")
    public ResponseEntity<List<SanteCarteDto>> enregistrerDisposition(@RequestBody List<SanteCarteDto> cartes) {
        Utilisateur user = authenticatedUserService.getAuthenticatedUser();
        return ResponseEntity.ok(santeTableauService.enregistrerDisposition(user, cartes));
    }

    @GetMapping("/preparations")
    public ResponseEntity<List<SantePreparationJourDto>> preparations(@RequestParam(defaultValue = "90") int jours) {
        Utilisateur user = authenticatedUserService.getAuthenticatedUser();
        return ResponseEntity.ok(santeTableauService.getPreparations(user, jours));
    }
}
