package com.kronos.chiron.seance.service.impl;

import org.mockito.Spy;

import java.time.ZoneId;

import java.time.Clock;

import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.dto.ExercicePratiqueDto;
import com.kronos.chiron.seance.dto.JournalDuMoisDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.persistence.BornesDuJournal;
import com.kronos.chiron.seance.persistence.ExercicePratique;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.DureeCompteeService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.HttpStatus;
import org.springframework.web.ErrorResponseException;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.YearMonth;
import java.time.temporal.WeekFields;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class JournalServiceTest {

    @Mock
    private SeanceRepository seanceRepository;
    @Mock
    private ExerciceRepository exerciceRepository;
    @Mock
    private UtilisateurRepository utilisateurRepository;
    @Mock
    private DureeCompteeService dureeCompteeService;
    @Mock
    private SeanceMapper seanceMapper;

    @Spy
    private Clock clock = Clock.system(ZoneId.of("Europe/Paris"));

    @InjectMocks
    private JournalServiceImpl journalService;

    @Test
    void getCurrentWeekNumber_matchesFrenchLocale() {
        int expected = LocalDate.now(clock).get(WeekFields.of(Locale.FRANCE).weekOfWeekBasedYear());
        assertThat(journalService.getCurrentWeekNumber()).isEqualTo(expected);
    }

    @Test
    void getSeancesForCurrentWeek_queriesWithCorrectWeekAndUser() {
        int currentWeek = journalService.getCurrentWeekNumber();
        when(seanceRepository.findByUtilisateurIdAndWeekNumberOrderByStartTimeDesc(1L, currentWeek))
                .thenReturn(List.of());

        List<SeanceDto> result = journalService.getSeancesForCurrentWeek(1L);

        assertThat(result).isEmpty();
        verify(seanceRepository).findByUtilisateurIdAndWeekNumberOrderByStartTimeDesc(1L, currentWeek);
    }

    @Test
    void getSeancesForCurrentWeek_mapsEachSeance() {
        int currentWeek = journalService.getCurrentWeekNumber();
        Seance seance = new Seance();
        seance.setId(10L);
        SeanceDto dto = new SeanceDto(10L, "Push", null, null, null, currentWeek, true, null, List.of());

        when(seanceRepository.findByUtilisateurIdAndWeekNumberOrderByStartTimeDesc(2L, currentWeek))
                .thenReturn(List.of(seance));
        when(seanceMapper.toDto(seance)).thenReturn(dto);

        List<SeanceDto> result = journalService.getSeancesForCurrentWeek(2L);

        assertThat(result).hasSize(1);
        assertThat(result.get(0).id()).isEqualTo(10L);
    }

    @Test
    void getSeancesForCurrentWeek_multipleSeances_returnsAll() {
        int currentWeek = journalService.getCurrentWeekNumber();
        Seance s1 = new Seance();
        s1.setId(1L);
        Seance s2 = new Seance();
        s2.setId(2L);
        SeanceDto d1 = new SeanceDto(1L, "A", null, null, null, currentWeek, true, null, List.of());
        SeanceDto d2 = new SeanceDto(2L, "B", null, null, null, currentWeek, true, null, List.of());

        when(seanceRepository.findByUtilisateurIdAndWeekNumberOrderByStartTimeDesc(3L, currentWeek))
                .thenReturn(List.of(s1, s2));
        when(seanceMapper.toDto(s1)).thenReturn(d1);
        when(seanceMapper.toDto(s2)).thenReturn(d2);

        List<SeanceDto> result = journalService.getSeancesForCurrentWeek(3L);

        assertThat(result).hasSize(2);
    }

    @Test
    void getHistorique_sessionLeftOpen_carriesItsEstimatedDuration() {
        Seance seance = new Seance();
        seance.setId(1L);
        when(seanceRepository.findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc("alice"))
                .thenReturn(List.of(seance));
        when(seanceMapper.toDto(seance))
                .thenReturn(new SeanceDto(1L, "Push", null, null, null, 9, true, null, List.of()));
        when(dureeCompteeService.parSeance("alice", List.of(seance)))
                .thenReturn(Map.of(1L, new DureeSeanceDto(68, true)));

        List<SeanceDto> historique = journalService.getHistorique("alice");

        assertThat(historique).singleElement().satisfies(dto -> assertThat(dto.duree().minutes()).isEqualTo(68));
    }

    @Test
    void getMois_sansMoisDemande_ouvreCeluiDeLaDerniereSeance() {
        givenBornes(LocalDateTime.of(2025, 1, 12, 18, 0), LocalDateTime.of(2026, 11, 28, 18, 0));

        JournalDuMoisDto journal = journalService.getMois("alice", null);

        assertThat(journal.mois()).isEqualTo(YearMonth.of(2026, 11));
        assertThat(journal.premierMois()).isEqualTo(YearMonth.of(2025, 1));
    }

    @Test
    void getMois_moisDemande_neLitQueCeMois() {
        givenBornes(LocalDateTime.of(2025, 1, 12, 18, 0), LocalDateTime.of(2026, 12, 21, 18, 0));
        Seance seance = new Seance();
        seance.setId(1L);
        when(seanceRepository.findJournalEntre("alice", LocalDateTime.of(2026, 2, 1, 0, 0),
                LocalDateTime.of(2026, 3, 1, 0, 0))).thenReturn(List.of(seance));
        when(seanceMapper.toDto(seance))
                .thenReturn(new SeanceDto(1L, "Push", null, null, null, 9, true, null, List.of()));
        when(dureeCompteeService.parSeance("alice", List.of(seance)))
                .thenReturn(Map.of(1L, new DureeSeanceDto(68, true)));

        JournalDuMoisDto journal = journalService.getMois("alice", YearMonth.of(2026, 2));

        assertThat(journal.seances()).singleElement()
                .satisfies(dto -> assertThat(dto.duree().minutes()).isEqualTo(68));
        verify(seanceRepository, never()).findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(any());
    }

    @Test
    void getMois_aucuneSeance_rendLeMoisCourantVide() {
        givenBornes(null, null);

        JournalDuMoisDto journal = journalService.getMois("alice", null);

        assertThat(journal).isEqualTo(new JournalDuMoisDto(YearMonth.now(clock), null, List.of()));
    }

    @Test
    void getPratiques_apresUneLonguePause_compteSurLesTroisMoisAvantLaDerniereSeance() {
        givenBornes(LocalDateTime.of(2024, 1, 12, 18, 0), LocalDateTime.of(2025, 6, 21, 18, 0));
        when(exerciceRepository.findPratiques("alice", LocalDateTime.of(2025, 3, 21, 18, 0)))
                .thenReturn(List.of(pratique(748L, 19), pratique(626L, 4)));

        assertThat(journalService.getPratiques("alice")).containsExactly(new ExercicePratiqueDto(748L, 19),
                new ExercicePratiqueDto(626L, 4));
    }

    @Test
    void getPratiques_aucuneSeance_neRendRien() {
        givenBornes(null, null);

        assertThat(journalService.getPratiques("alice")).isEmpty();
        verify(exerciceRepository, never()).findPratiques(any(), any());
    }

    private static ExercicePratique pratique(long definitionId, long fois) {
        return new ExercicePratique() {
            @Override
            public Long getDefinitionId() {
                return definitionId;
            }

            @Override
            public long getFois() {
                return fois;
            }
        };
    }

    private void givenBornes(LocalDateTime premiere, LocalDateTime derniere) {
        when(seanceRepository.findBornes("alice")).thenReturn(new BornesDuJournal() {
            @Override
            public LocalDateTime getPremiere() {
                return premiere;
            }

            @Override
            public LocalDateTime getDerniere() {
                return derniere;
            }
        });
    }

    @Test
    void getLastPerformance_nothingInTheLastWeeks_isNotFound() {
        when(utilisateurRepository.findByUsername("alice"))
                .thenReturn(Optional.of(Utilisateur.builder().id(1L).username("alice").build()));
        when(exerciceRepository.findLastPerformance(eq(1L), eq(7L), any())).thenReturn(Optional.empty());

        assertThatThrownBy(() -> journalService.getLastPerformance("alice", 7L))
                .isInstanceOfSatisfying(ErrorResponseException.class,
                        e -> assertThat(e.getStatusCode()).isEqualTo(HttpStatus.NOT_FOUND));
    }
}
