package com.kronos.chiron.programme.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.programme.dto.PropositionSeanceDto;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.seance.model.Seance;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/programmes")
@RequiredArgsConstructor
public class ProgrammeController {

    private final ProgrammeService programmeService;
    private final SeanceMapper seanceMapper;
    private final AuthenticatedUserService authenticatedUserService;
    private final DureeCompteeService dureeCompteeService;

    @GetMapping
    public ResponseEntity<List<SeanceDto>> getProgrammes() {
        List<SeanceDto> dtos = programmeService.getProgrammes(athleteConnecte()).stream()
                .map(seanceMapper::toDto)
                .toList();
        return ResponseEntity.ok(dtos);
    }

    @PostMapping
    public ResponseEntity<String> creerProgramme(@RequestParam(required = false) String forUsername,
            @RequestBody SeanceDto seanceDto) {
        Seance savedSeance = programmeService.sauvegarderProgramme(athleteConnecte(), seanceDto, forUsername);
        return ResponseEntity.ok("Program saved with ID: " + savedSeance.getId());
    }

    @GetMapping("/propositions")
    public ResponseEntity<List<PropositionSeanceDto>> getPropositions() {
        return ResponseEntity.ok(programmeService.getPropositions(athleteConnecte()));
    }

    @GetMapping("/preparees")
    public ResponseEntity<List<PropositionSeanceDto>> getPreparees() {
        return ResponseEntity.ok(programmeService.getPropositionsPreparees(athleteConnecte()));
    }

    @GetMapping("/{id}")
    public ResponseEntity<SeanceDto> getProgrammeById(@PathVariable Long id) {
        Seance seance = programmeService.getProgrammeById(id, athleteConnecte());
        SeanceDto dto = seanceMapper.toDto(seance);
        if (!seance.isHistorique()) return ResponseEntity.ok(dto);
        String athlete = seance.getUtilisateur().getUsername();
        return ResponseEntity.ok(dto.avecDuree(dureeCompteeService.parSeance(athlete, List.of(seance)).get(id)));
    }

    @PostMapping("/{id}/copy")
    public ResponseEntity<String> copyProgrammeToMyProfile(@PathVariable Long id) {
        Seance copiedSeance = programmeService.copyProgramme(id, athleteConnecte());
        return ResponseEntity.ok("Program copied with ID: " + copiedSeance.getId());
    }

    @PutMapping("/order")
    public ResponseEntity<Void> reorderProgrammes(@RequestBody List<Long> orderedIds) {
        programmeService.reorderProgrammes(athleteConnecte(), orderedIds);
        return ResponseEntity.ok().build();
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteProgramme(@PathVariable Long id) {
        programmeService.deleteProgramme(id, athleteConnecte());
        return ResponseEntity.ok().build();
    }

    // WHY: l'application envoie encore un paramètre username, et les versions Android installées
    // continueront de le faire. Il est ignoré : quiconque le changeait lisait, modifiait ou
    // supprimait les séances d'un autre. Seul le jeton dit qui demande.
    private String athleteConnecte() {
        return authenticatedUserService.getAuthenticatedUsername();
    }
}
