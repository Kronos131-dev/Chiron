package com.kronos.chiron.salle.controller;

import com.kronos.chiron.salle.dto.MesSallesDto;
import com.kronos.chiron.salle.dto.RepereRequest;
import com.kronos.chiron.salle.dto.SalleDeSeanceRequest;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.salle.dto.SalleRequest;
import com.kronos.chiron.salle.service.SalleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/salles")
@RequiredArgsConstructor
public class SalleController {

    private final SalleService salles;

    @GetMapping
    public ResponseEntity<MesSallesDto> lire(Authentication auth) {
        return ResponseEntity.ok(salles.lire(auth.getName()));
    }

    @PostMapping
    public ResponseEntity<SalleDto> creer(@Valid @RequestBody SalleRequest demande, Authentication auth) {
        return ResponseEntity.ok(salles.creer(auth.getName(), demande.nom()));
    }

    @PutMapping("/{id}")
    public ResponseEntity<SalleDto> renommer(@PathVariable Long id, @Valid @RequestBody SalleRequest demande,
            Authentication auth) {
        return ResponseEntity.ok(salles.renommer(auth.getName(), id, demande.nom()));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> supprimer(@PathVariable Long id, Authentication auth) {
        salles.supprimer(auth.getName(), id);
        return ResponseEntity.noContent().build();
    }

    @PutMapping("/{id}/exercices/{definitionId}")
    public ResponseEntity<SalleDto> ranger(@PathVariable Long id, @PathVariable Long definitionId,
            @Valid @RequestBody RepereRequest demande, Authentication auth) {
        return ResponseEntity.ok(salles.ranger(auth.getName(), id,
                List.of(new SalleExerciceDto(definitionId, demande.repere()))));
    }

    @DeleteMapping("/{id}/exercices/{definitionId}")
    public ResponseEntity<SalleDto> retirer(@PathVariable Long id, @PathVariable Long definitionId,
            Authentication auth) {
        return ResponseEntity.ok(salles.retirer(auth.getName(), id, definitionId));
    }

    @PutMapping("/seances/{seanceId}")
    public ResponseEntity<Void> situer(@PathVariable Long seanceId, @RequestBody SalleDeSeanceRequest demande,
            Authentication auth) {
        salles.situer(auth.getName(), seanceId, demande.salleId());
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/{id}/anciennes-seances")
    public ResponseEntity<SalleDto> rattacherLesAnciennesSeances(@PathVariable Long id, Authentication auth) {
        return ResponseEntity.ok(salles.rattacherLesAnciennesSeances(auth.getName(), id));
    }
}
