package com.kronos.chiron.coach.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.model.MouvementType;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import java.util.List;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ExerciceToolsTest {

    @Mock
    private ExerciceDefinitionService exercices;

    @InjectMocks
    private ExerciceTools tools;

    private static ExerciceDefinitionDto fiche(String miseEnPlace, String execution, String erreurs) {
        return new ExerciceDefinitionDto(1L, "Développé couché", "Bench Press", null, null, MuscleGroup.PECTORAUX,
                List.of(), TypeEquipement.BARRE, NiveauDifficulte.INTERMEDIAIRE, execution, null, null, null,
                MouvementType.POUSSEE, false, 1, "Pousser la barre allongé.", null, miseEnPlace, null, erreurs, null,
                List.of());
    }

    private String chercher(ExerciceDefinitionDto fiche) {
        when(exercices.search("développé", null, null, null)).thenReturn(List.of(fiche));
        return tools.chercherExercices("développé", null, null, null).texte();
    }

    @Test
    void chercherExercices_ficheComplete_donnePlacementExecutionEtErreurs() {
        assertThat(chercher(fiche("Pieds à plat.", "Descends la barre.", "Décoller les fesses.")))
                .containsSubsequence("Mise en place : Pieds à plat.", "Exécution : Descends la barre.",
                        "Erreurs à éviter : Décoller les fesses.");
    }

    @Test
    void chercherExercices_ficheSansConsigne_seContenteDuResume() {
        assertThat(chercher(fiche(null, null, null))).contains("Exécution : Pousser la barre allongé.")
                .doesNotContain("Mise en place").doesNotContain("Erreurs");
    }
}
