package com.kronos.chiron.exercice.persistence;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ExerciceDefinitionRepository extends JpaRepository<ExerciceDefinition, Long> {

    Optional<ExerciceDefinition> findByExternalId(String externalId);

    @Query(value = "SELECT image0 FROM exercice_definition WHERE id = :id", nativeQuery = true)
    byte[] findImage0ById(@Param("id") Long id);

    @Query(value = "SELECT image1 FROM exercice_definition WHERE id = :id", nativeQuery = true)
    byte[] findImage1ById(@Param("id") Long id);

    @Query("SELECT new com.kronos.chiron.exercice.persistence.NomExercice(d.id, COALESCE(d.nomFr, d.nomEn), "
            + "d.nomEn) FROM ExerciceDefinition d ORDER BY d.id")
    List<NomExercice> findNoms();

    @Modifying
    @Query("UPDATE ExerciceDefinition e SET e.usageCount = e.usageCount + 1 WHERE e.id IN :ids")
    void incrementUsageCount(@Param("ids") Collection<Long> ids);
}
