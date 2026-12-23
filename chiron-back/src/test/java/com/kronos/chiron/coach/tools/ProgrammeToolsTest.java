package com.kronos.chiron.coach.tools;

import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.seance.dto.DegressifDto;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.mockito.ArgumentCaptor;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

class ProgrammeToolsTest {

    private final ProgrammeService programmes = mock(ProgrammeService.class);
    private final SeanceMapper mapper = mock(SeanceMapper.class);
    private final ToolUserResolver resolver = mock(ToolUserResolver.class);
    private final ProgrammeTools outils = new ProgrammeTools(programmes, mock(ExerciceDefinitionService.class), mapper,
            resolver);

    private final SerieDto degressive = new SerieDto(80.0, 8, null, List.of(new DegressifDto(60.0, 8)), null, null,
            null, null, null, null);
    private final ExerciceDto couche = new ExerciceDto(1L, "Développé couché", null, 5L, List.of(degressive), 9L,
            "SUPERSET", null, null, false, null);
    private final ExerciceDto dips = new ExerciceDto(2L, "Dips", "Buste penché", 6L, List.of(degressive), 9L,
            "SUPERSET", null, null, false, 90);

    @BeforeEach
    void setUp() {
        Seance seance = new Seance();
        seance.setId(144L);
        when(resolver.load("compte:7")).thenReturn(Utilisateur.builder().id(7L).username("athlete").build());
        when(programmes.getProgrammes("athlete")).thenReturn(List.of(seance));
        when(mapper.toDto(seance)).thenReturn(
                new SeanceDto(144L, "Push", null, null, null, 0, false, null, List.of(couche, dips)));
    }

    @Test
    void modifier_onlyTheCue_leavesEverythingElseUntouched() {
        outils.modifierExerciceDuProgramme("compte:7", 144L, 1, "développé couché", null, null, null,
                "Coudes à 45 degrés", null);

        List<ExerciceDto> envoyes = envoyes();
        assertThat(envoyes.getFirst().commentaire()).isEqualTo("Coudes à 45 degrés");
        assertThat(envoyes.getFirst().series()).containsExactly(degressive);
        assertThat(envoyes.getFirst().blockId()).isEqualTo(9L);
        assertThat(envoyes.get(1)).isEqualTo(dips);
    }

    @Test
    void modifier_positionHoldingAnotherExercise_changesNothing() {
        String reponse = outils.modifierExerciceDuProgramme("compte:7", 144L, 2, "Développé couché", null, null, 120,
                null, null);

        assertThat(reponse).contains("introuvable");
        verify(programmes, never()).sauvegarderProgramme(any(), any());
    }

    @Test
    void modifier_programmeOfSomeoneElse_isNotFound() {
        assertThat(outils.modifierExerciceDuProgramme("compte:7", 999L, 1, "Développé couché", null, null, 120, null,
                null))
                .contains("introuvable");
    }

    @Test
    void modifier_oneSideAtATime_letsTheServerRecomputeTheLoads() {
        outils.modifierExerciceDuProgramme("compte:7", 144L, 1, "Développé couché", null, null, null, null, true);

        assertThat(envoyes().getFirst().unilateral()).isTrue();
        assertThat(envoyes().getFirst().charges()).isNull();
    }

    @Test
    void retirer_keepsTheOthers() {
        outils.retirerExerciceDuProgramme("compte:7", 144L, 1, "Développé couché");

        assertThat(envoyes()).containsExactly(dips);
    }

    private List<ExerciceDto> envoyes() {
        ArgumentCaptor<SeanceDto> envoi = ArgumentCaptor.forClass(SeanceDto.class);
        verify(programmes).sauvegarderProgramme(eq("athlete"), envoi.capture());
        return envoi.getValue().exercices();
    }
}
