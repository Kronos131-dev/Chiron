package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.ExercicePratiqueDto;
import com.kronos.chiron.seance.dto.JournalDuMoisDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.BornesDuJournal;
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
import java.time.YearMonth;
import java.time.temporal.WeekFields;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

@Service
@RequiredArgsConstructor
public class JournalServiceImpl implements JournalService {

    private static final int SEMAINES_DE_RECUL = 6;
    private static final int MOIS_DE_PRATIQUE = 3;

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
        return lire(username,
                seanceRepository.findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(username));
    }

    @Transactional(readOnly = true)
    @Override
    public JournalDuMoisDto getMois(String username, YearMonth demande) {
        BornesDuJournal bornes = seanceRepository.findBornes(username);
        if (bornes.getPremiere() == null) {
            return new JournalDuMoisDto(demande == null ? YearMonth.now(clock) : demande, null, List.of());
        }
        YearMonth mois = demande == null ? YearMonth.from(bornes.getDerniere()) : demande;
        List<Seance> seances = seanceRepository.findJournalEntre(username, mois.atDay(1).atStartOfDay(),
                mois.plusMonths(1).atDay(1).atStartOfDay());
        return new JournalDuMoisDto(mois, YearMonth.from(bornes.getPremiere()), lire(username, seances));
    }

    private List<SeanceDto> lire(String username, List<Seance> seances) {
        Map<Long, DureeSeanceDto> durees = dureeCompteeService.parSeance(username, seances);
        return seances.stream()
                .map(seance -> seanceMapper.toDto(seance).avecDuree(durees.get(seance.getId()))).toList();
    }

    @Transactional(readOnly = true)
    @Override
    public List<ExercicePratiqueDto> getPratiques(String username) {
        LocalDateTime derniereSeance = seanceRepository.findBornes(username).getDerniere();
        if (derniereSeance == null) return List.of();
        return exerciceRepository.findPratiques(username, derniereSeance.minusMonths(MOIS_DE_PRATIQUE)).stream()
                .map(pratique -> new ExercicePratiqueDto(pratique.getDefinitionId(), pratique.getFois()))
                .toList();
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

    @Transactional
    @Override
    public void rattacherVideo(String username, Long serieId, UUID videoCle) {
        Utilisateur utilisateur = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));
        Serie serie = seanceRepository.findSerie(utilisateur.getId(), serieId)
                .filter(trouvee -> trouvee.getExercice().getSeance().isHistorique())
                .orElseThrow(() -> notFound("série", serieId));
        serie.setVideoCle(videoCle);
    }

    @Override
    public int getCurrentWeekNumber() {
        WeekFields weekFields = WeekFields.of(Locale.FRANCE);
        return LocalDate.now(clock).get(weekFields.weekOfWeekBasedYear());
    }
}
