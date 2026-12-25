package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.seance.service.JournalService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.WeekFields;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.stream.Collectors;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

@Service
@RequiredArgsConstructor
public class JournalServiceImpl implements JournalService {

    private static final int SEMAINES_DE_RECUL = 6;

    private final SeanceRepository seanceRepository;
    private final ExerciceRepository exerciceRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final DureeCompteeService dureeCompteeService;
    private final SeanceMapper seanceMapper;
    private final Clock clock;

    @Override
    public List<SeanceDto> getSeancesForCurrentWeek(Long utilisateurId) {
        int currentWeek = getCurrentWeekNumber();
        List<Seance> seances = seanceRepository.findByUtilisateurIdAndWeekNumberOrderByStartTimeDesc(utilisateurId,
                currentWeek);

        return seances.stream()
                .map(seanceMapper::toDto)
                .collect(Collectors.toList());
    }

    @Transactional(readOnly = true)
    @Override
    public List<SeanceDto> getHistorique(String username) {
        List<Seance> historique = seanceRepository
                .findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(username);
        Map<Long, DureeSeanceDto> durees = dureeCompteeService.parSeance(username, historique);
        return historique.stream()
                .map(seance -> seanceMapper.toDto(seance).avecDuree(durees.get(seance.getId()))).toList();
    }

    @Transactional(readOnly = true)
    @Override
    public ExerciceDto getLastPerformance(String username, Long definitionId) {
        Utilisateur utilisateur = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));
        return exerciceRepository
                .findLastPerformance(utilisateur.getId(), definitionId,
                        LocalDateTime.now(clock).minusWeeks(SEMAINES_DE_RECUL))
                .map(seanceMapper::toExerciceDto)
                .orElseThrow(() -> notFound("No recent performance found for this exercise"));
    }

    @Override
    public int getCurrentWeekNumber() {
        WeekFields weekFields = WeekFields.of(Locale.FRANCE);
        return LocalDate.now(clock).get(weekFields.weekOfWeekBasedYear());
    }
}
