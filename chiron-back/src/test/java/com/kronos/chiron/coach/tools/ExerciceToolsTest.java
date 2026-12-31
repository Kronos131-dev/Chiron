package com.kronos.chiron.coach.tools;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.when;

import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.model.MouvementType;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import java.util.List;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class ExerciceToolsTest {

    private static final Tour COACH = Tour.duCoach(7L, null, "cle", false);
    private static final Tour ASSISTANT = Tour.deLAssistant(7L);

    @Mock
    private ExerciceDefinitionService exercices;

    @Mock
    private ExerciceRepository passages;

    @Mock
    private Athletes athletes;

    @Mock
    private SalleService salles;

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
        return tools.chercherExercices(COACH, "développé", null, null, null).texte();
    }

    private static ExerciceCatalogueDto machine(long id, String nomFr, String nomEn, TypeEquipement materiel) {
        return new ExerciceCatalogueDto(id, nomFr, nomEn, List.of(), MuscleGroup.PECTORAUX, List.of(), materiel,
                MouvementType.POUSSEE, NiveauDifficulte.DEBUTANT, false, 1, false, null, null, null, null, null, null);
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

    @Test
    void chercherExercices_assistantWithoutAName_readsEveryMachineInBothLanguages() {
        List<ExerciceCatalogueDto> machines = IntStream.rangeClosed(1, 60)
                .mapToObj(i -> machine(i, "Machine " + i, "Press " + i, TypeEquipement.MACHINE)).toList();
        when(exercices.catalogue()).thenReturn(IntStream.rangeClosed(0, 60).mapToObj(
                i -> i == 60 ? machine(99, "Curl à la poulie", null, TypeEquipement.POULIE) : machines.get(i))
                .toList());

        String texte = tools.chercherExercices(ASSISTANT, null, null, TypeEquipement.MACHINE, null).texte();

        assertThat(texte).startsWith("60 exercices").contains("#1 Machine 1 / Press 1 — pectoraux, machine, poussee")
                .contains("#60 Machine 60").doesNotContain("#99", "autres");
    }

    @Test
    void chercherExercices_coachWithoutAName_keepsAShortList() {
        ExerciceDefinitionDto fiche = fiche(null, null, null);
        when(exercices.search(null, null, "MACHINE", null)).thenReturn(IntStream.range(0, 12).mapToObj(i -> fiche)
                .toList());

        String texte = tools.chercherExercices(COACH, null, null, TypeEquipement.MACHINE, null).texte();

        assertThat(texte.lines().filter(ligne -> ligne.startsWith("#"))).hasSize(10);
        assertThat(texte).endsWith("et d'autres : ajoute un critère.");
    }

    @Test
    void chercherExercices_identifier_readsThatVeryEntry() {
        when(exercices.getById(1L)).thenReturn(fiche("Pieds à plat.", null, null));

        assertThat(tools.chercherExercices(ASSISTANT, "#1", null, null, null).texte())
                .contains("#1 Développé couché", "Mise en place : Pieds à plat.");
    }

    @Test
    void lireExercice_identifierNeverDone_namesTheExercise() {
        when(athletes.de(ASSISTANT)).thenReturn(Utilisateur.builder().id(7L).username("alice").build());
        when(passages.findDerniersPassages(eq("alice"), eq(1L), any())).thenReturn(List.of());
        when(exercices.getById(1L)).thenReturn(fiche(null, null, null));

        assertThat(tools.lireExercice(ASSISTANT, "#1", null).texte())
                .isEqualTo("Aucun passage sur « Développé couché » dans le carnet.");
    }
}
