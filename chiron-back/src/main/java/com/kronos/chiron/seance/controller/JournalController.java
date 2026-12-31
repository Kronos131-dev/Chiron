package com.kronos.chiron.seance.controller;

import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.ExercicePratiqueDto;
import com.kronos.chiron.seance.dto.JournalDuMoisDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.dto.RattachementVideoDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.service.JournalService;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.YearMonth;
import java.util.List;

@RestController
@RequestMapping("/api/journal")
@RequiredArgsConstructor
public class JournalController {

    private final JournalService journalService;
    private final PassagePrecedentService passagePrecedentService;

    // WHY: l'application envoie encore un paramètre username, et les versions Android installées
    // continueront de le faire. Il est ignoré : quiconque le changeait lisait le journal d'un
    // autre. Seul le jeton dit de qui il s'agit.
    @GetMapping("/historique")
    public ResponseEntity<List<SeanceDto>> getHistorique(Authentication auth) {
        return ResponseEntity.ok(journalService.getHistorique(auth.getName()));
    }

    @GetMapping("/mois")
    public ResponseEntity<JournalDuMoisDto> getMois(@RequestParam(required = false) YearMonth mois,
            Authentication auth) {
        return ResponseEntity.ok(journalService.getMois(auth.getName(), mois));
    }

    @GetMapping("/pratiques")
    public ResponseEntity<List<ExercicePratiqueDto>> getPratiques(Authentication auth) {
        return ResponseEntity.ok(journalService.getPratiques(auth.getName()));
    }

    @GetMapping("/passage-precedent")
    public ResponseEntity<PassagePrecedentDto> passagePrecedent(@RequestParam Long definitionId, Authentication auth) {
        return passagePrecedentService.dernierPassage(auth.getName(), definitionId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @PutMapping("/series/{serieId}/video")
    public ResponseEntity<Void> rattacherVideo(@PathVariable Long serieId,
            @RequestBody RattachementVideoDto rattachement, Authentication auth) {
        journalService.rattacherVideo(auth.getName(), serieId, rattachement.cle());
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/last-performance")
    public ResponseEntity<ExerciceDto> getLastPerformance(@RequestParam Long definitionId, Authentication auth) {
        return ResponseEntity.ok(journalService.getLastPerformance(auth.getName(), definitionId));
    }
}
