package com.kronos.chiron.exercice.persistence;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.data.jpa.test.autoconfigure.DataJpaTest;
import org.springframework.boot.jpa.test.autoconfigure.TestEntityManager;
import org.springframework.test.context.ActiveProfiles;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;

@DataJpaTest
@ActiveProfiles("test")
class ExerciceDefinitionRepositoryTest {

    @Autowired
    private TestEntityManager em;
    @Autowired
    private ExerciceDefinitionRepository repository;

    private ExerciceDefinition bench;
    private ExerciceDefinition squat;
    private ExerciceDefinition pullUp;

    @BeforeEach
    void setUp() {
        bench = em.persist(ExerciceDefinition.builder()
                .externalId("Barbell_Bench_Press")
                .nomEn("Barbell Bench Press")
                .nomFr("Développé couché barre")
                .musclePrincipal(MuscleGroup.PECTORAUX)
                .typeEquipement(TypeEquipement.BARRE)
                .difficulte(NiveauDifficulte.INTERMEDIAIRE)
                .build());

        squat = em.persist(ExerciceDefinition.builder()
                .externalId("Barbell_Squat")
                .nomEn("Barbell Squat")
                .nomFr("Squat barre")
                .musclePrincipal(MuscleGroup.QUADRICEPS)
                .typeEquipement(TypeEquipement.BARRE)
                .difficulte(NiveauDifficulte.INTERMEDIAIRE)
                .build());

        pullUp = em.persist(ExerciceDefinition.builder()
                .externalId("Pull_Up")
                .nomEn("Pull-Up")
                .nomFr(null)
                .musclePrincipal(MuscleGroup.DOS)
                .typeEquipement(TypeEquipement.BARRE_FIXE)
                .difficulte(NiveauDifficulte.AVANCE)
                .build());

        em.flush();
    }

    @Test
    void findNoms_fallsBackToTheEnglishName() {
        assertThat(repository.findNoms()).map(NomExercice::pourLeModele).containsExactly(
                "Développé couché barre | Barbell Bench Press", "Squat barre | Barbell Squat", "Pull-Up");
    }

    @Test
    void findByExternalId_found() {
        Optional<ExerciceDefinition> result = repository.findByExternalId("Barbell_Squat");
        assertThat(result).isPresent();
        assertThat(result.get().getNomEn()).isEqualTo("Barbell Squat");
    }

    @Test
    void findByExternalId_notFound() {
        assertThat(repository.findByExternalId("unknown_id")).isEmpty();
    }

    @Test
    void findById_definitionAvecAlias_restitueLesAlias() {
        // Given
        squat.getAlias().add("Back squat");
        em.flush();
        em.clear();

        // When
        ExerciceDefinition relu = repository.findById(squat.getId()).orElseThrow();

        // Then
        assertThat(relu.getAlias()).containsExactly("Back squat");
    }
}
