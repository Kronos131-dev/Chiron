package com.kronos.chiron.exercice.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneOffset;
import java.util.List;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

@ExtendWith(MockitoExtension.class)
class RechercheExercicesTest {

    private static final long COUCHE = 1;
    private static final long CHAINES = 2;
    private static final long TIRAGE = 3;
    private static final long SQUAT = 4;
    private static final long TRACTION = 5;

    @Mock
    private ExerciceDefinitionRepository repository;

    private RechercheExercices recherche;

    @BeforeEach
    void preparer() {
        recherche = new RechercheExercices(repository,
                Clock.fixed(Instant.parse("2026-12-23T08:00:00Z"), ZoneOffset.UTC));
        when(repository.findAll()).thenReturn(List.of(
                fiche(COUCHE, "Développé couché à la barre", "Barbell Bench Press", MuscleGroup.PECTORAUX,
                        TypeEquipement.BARRE, 40, "Développé couché", "Bench press"),
                fiche(CHAINES, "Développé couché aux chaînes", "Chain Press", MuscleGroup.PECTORAUX,
                        TypeEquipement.AUTRE, 0),
                fiche(TIRAGE, "Tirage poitrine à la poulie haute", "Lat Pulldown", MuscleGroup.DOS,
                        TypeEquipement.POULIE, 10, "Tirage vertical"),
                fiche(SQUAT, "Squat à la barre", "Barbell Squat", MuscleGroup.QUADRICEPS, TypeEquipement.BARRE, 30,
                        "Back squat"),
                fiche(TRACTION, null, "Pull-Up", MuscleGroup.DOS, TypeEquipement.BARRE_FIXE, 5)));
    }

    private static ExerciceDefinition fiche(Long id, String nomFr, String nomEn, MuscleGroup muscle,
            TypeEquipement equipement, long usage, String... alias) {
        return ExerciceDefinition.builder().id(id).nomFr(nomFr).nomEn(nomEn).musclePrincipal(muscle)
                .typeEquipement(equipement).difficulte(NiveauDifficulte.INTERMEDIAIRE).usageCount(usage)
                .alias(List.of(alias)).build();
    }

    private List<Long> chercher(String q) {
        return recherche.chercher(q, null, null, null);
    }

    @Test
    void chercher_sansAccentNiMajuscule_trouveLeNomFrancais() {
        assertThat(chercher("DEVELOPPE couche")).containsExactly(COUCHE, CHAINES);
    }

    @Test
    void chercher_ancienNomDevenuAlias_metLaFicheEnTete() {
        assertThat(chercher("tirage vertical")).containsExactly(TIRAGE);
    }

    @Test
    void chercher_motsDansLeDesordre_trouveQuandMeme() {
        assertThat(chercher("barre squat")).containsExactly(SQUAT);
    }

    @Test
    void chercher_uneFauteDeFrappe_trouveQuandMeme() {
        assertThat(chercher("squta")).containsExactly(SQUAT);
        assertThat(chercher("tirrage")).containsExactly(TIRAGE);
    }

    @Test
    void chercher_nomExactEtNomPlusLong_prefereLExact() {
        assertThat(chercher("développé couché aux chaînes")).first().isEqualTo(CHAINES);
    }

    @Test
    void chercher_ficheSansNomFrancais_trouveParLeNomAnglais() {
        assertThat(chercher("pull up")).containsExactly(TRACTION);
    }

    @Test
    void chercher_sansTexte_classeParPopularite() {
        assertThat(chercher(" ")).containsExactly(COUCHE, SQUAT, TIRAGE, TRACTION, CHAINES);
    }

    @Test
    void chercher_filtresCumules_lesAppliqueTous() {
        assertThat(recherche.chercher(null, MuscleGroup.DOS, TypeEquipement.POULIE, null)).containsExactly(TIRAGE);
        assertThat(recherche.chercher("squat", MuscleGroup.DOS, null, null)).isEmpty();
    }

    @Test
    void chercher_rienDeProche_neRetourneRien() {
        assertThat(chercher("xyzzyx")).isEmpty();
    }

    @Test
    void chercher_deuxFoisDeSuite_neLitLaBaseQuUneFois() {
        chercher("squat");
        chercher("traction");

        verify(repository, times(1)).findAll();
    }
}
