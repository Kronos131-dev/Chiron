package com.kronos.chiron.coach.tools;

import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.nutrition.service.RecetteService;
import com.kronos.chiron.nutrition.service.SemaineTypeService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.Spy;
import org.mockito.junit.jupiter.MockitoExtension;
import org.mockito.junit.jupiter.MockitoSettings;
import org.mockito.quality.Strictness;

import java.time.Clock;
import java.time.Instant;
import java.time.LocalDate;
import java.time.ZoneId;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
@MockitoSettings(strictness = Strictness.LENIENT)
class NutritionToolsTest {

    private static final String MEMORY_ID = "42";
    private static final LocalDate AUJOURDHUI = LocalDate.of(2026, 8, 16);

    @Mock
    private JournalAlimentaireService journal;
    @Mock
    private ObjectifNutritionService objectifs;
    @Mock
    private PeseeService pesees;
    @Mock
    private RecetteService recettes;
    @Mock
    private SemaineTypeService semaineType;
    @Mock
    private ToolUserResolver toolUserResolver;
    @Spy
    private Clock clock = Clock.fixed(Instant.parse("2026-08-16T10:00:00Z"), ZoneId.of("Europe/Paris"));
    @InjectMocks
    private NutritionTools nutritionTools;

    @BeforeEach
    void setUp() {
        when(toolUserResolver.load(MEMORY_ID)).thenReturn(Utilisateur.builder().id(7L).username("athlete").build());
    }

    @Test
    void getApportJournalier_noDate_readsTodayAndGivesTheGap() {
        when(journal.journee("athlete", AUJOURDHUI)).thenReturn(new JourneeDto(AUJOURDHUI,
                new MacrosDto(2500, 160, 300, 70), new MacrosDto(2000, 150, 200, 60), List.of(), List.of()));

        assertThat(nutritionTools.getApportJournalier(MEMORY_ID, null)).contains("500 kcal en dessous");
    }

    @Test
    void getApportJournalier_unreadableDate_asksForAnotherFormat() {
        assertThat(nutritionTools.getApportJournalier(MEMORY_ID, "hier")).contains("Date invalide");
        verifyNoInteractions(journal);
    }

    @Test
    void analyserEquilibreMacros_onlyCountsDaysWithData() {
        when(journal.bilans("athlete", AUJOURDHUI.minusDays(6), AUJOURDHUI)).thenReturn(List.of(
                new BilanDuJourDto(AUJOURDHUI.minusDays(1), null, null),
                new BilanDuJourDto(AUJOURDHUI, new MacrosDto(2000, 150, 200, 60), new MacrosDto(2500, 1, 1, 1))));

        assertThat(nutritionTools.analyserEquilibreMacros(MEMORY_ID, null)).contains("dont 1 renseigné", "20 %");
    }

    @Test
    void getEvolutionPoids_weightGoingDown_saysLoss() {
        when(pesees.entre("athlete", AUJOURDHUI.minusDays(29), AUJOURDHUI)).thenReturn(List.of(
                new PeseeDto(AUJOURDHUI.minusDays(20), 84.0), new PeseeDto(AUJOURDHUI, 82.0)));

        assertThat(nutritionTools.getEvolutionPoids(MEMORY_ID, null)).contains("-2,0 kg (perte)");
    }

    @Test
    void getPlanningRepas_nothingPlanned_saysSo() {
        assertThat(nutritionTools.getPlanningRepas(MEMORY_ID)).contains("Aucun repas prévu", "Aucun repas créé");
    }
}
