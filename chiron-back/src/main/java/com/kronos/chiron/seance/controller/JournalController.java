package com.kronos.chiron.seance.controller;

import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import lombok.RequiredArgsConstructor;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/journal")
@RequiredArgsConstructor
public class JournalController {

    private final SeanceRepository seanceRepository;
    private final ExerciceRepository exerciceRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final SeanceMapper seanceMapper;
    private final Clock clock;
    private final PassagePrecedentService passagePrecedentService;
    private final DureeCompteeService dureeCompteeService;

    @GetMapping("/historique")
    public ResponseEntity<List<SeanceDto>> getHistorique(@RequestParam String username) {
        List<Seance> historique = seanceRepository
                .findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(username);
        Map<Long, DureeSeanceDto> durees = dureeCompteeService.parSeance(username, historique);
        List<SeanceDto> dtos = historique.stream()
                .map(seance -> seanceMapper.toDto(seance).avecDuree(durees.get(seance.getId()))).toList();
        return ResponseEntity.ok(dtos);
    }

    @GetMapping("/passage-precedent")
    public ResponseEntity<PassagePrecedentDto> passagePrecedent(@RequestParam Long definitionId, Authentication auth) {
        return passagePrecedentService.dernierPassage(auth.getName(), definitionId)
                .map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/last-performance")
    public ResponseEntity<ExerciceDto> getLastPerformance(@RequestParam String username,
            @RequestParam Long definitionId) {
        Utilisateur user = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));

        LocalDateTime since = LocalDateTime.now(clock).minusWeeks(6);
        Optional<Exercice> lastExoOpt = exerciceRepository.findLastPerformance(user.getId(), definitionId, since);

        if (lastExoOpt.isEmpty()) {
            throw notFound("No recent performance found for this exercise");
        }

        return ResponseEntity.ok(seanceMapper.toExerciceDto(lastExoOpt.get()));
    }
}
