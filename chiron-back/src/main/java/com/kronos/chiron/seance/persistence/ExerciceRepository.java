package com.kronos.chiron.seance.persistence;

import com.kronos.chiron.seance.model.Exercice;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface ExerciceRepository extends JpaRepository<Exercice, Long> {

    @Query("SELECT e FROM Exercice e JOIN e.seance s WHERE s.utilisateur.id = :utilisateurId "
            + "AND s.historique = true AND e.definition.id = :definitionId AND s.startTime >= :since "
            + "ORDER BY COALESCE(e.startTime, s.startTime) DESC")
    List<Exercice> findRecentHistoricExercisesByDefinition(
            @Param("utilisateurId") Long utilisateurId,
            @Param("definitionId") Long definitionId,
            @Param("since") java.time.LocalDateTime since);

    @Query("SELECT e FROM Exercice e JOIN FETCH e.seance s WHERE s.utilisateur.username = :username "
            + "AND s.historique = true AND e.definition.id = :definitionId AND s.startTime IS NOT NULL "
            + "ORDER BY s.startTime DESC")
    List<Exercice> findPassages(@Param("username") String username, @Param("definitionId") Long definitionId);

    @Query("SELECT e FROM Exercice e JOIN FETCH e.seance s WHERE s.utilisateur.username = :username "
            + "AND s.historique = true AND e.definition.id = :definitionId AND s.startTime IS NOT NULL "
            + "ORDER BY s.startTime DESC")
    List<Exercice> findDerniersPassages(@Param("username") String username, @Param("definitionId") Long definitionId,
            Limit limite);

    @Query("SELECT e FROM Exercice e JOIN FETCH e.seance s WHERE s.utilisateur.username = :username "
            + "AND s.historique = true AND e.definition IS NULL AND LOWER(e.nom) = LOWER(:nom) "
            + "AND s.startTime IS NOT NULL ORDER BY s.startTime DESC")
    List<Exercice> findDerniersPassagesHorsBibliotheque(@Param("username") String username, @Param("nom") String nom,
            Limit limite);

    @Query("SELECT e.definition.id FROM Exercice e JOIN e.seance s WHERE s.utilisateur.username = :username "
            + "AND s.historique = true AND e.definition IS NOT NULL AND s.startTime >= :depuis "
            + "GROUP BY e.definition.id ORDER BY COUNT(e) DESC, e.definition.id")
    List<Long> findHabitudes(@Param("username") String username, @Param("depuis") java.time.LocalDateTime depuis,
            Limit limite);

    @Query("""
            SELECT e.definition.id AS definitionId, COUNT(DISTINCT s.id) AS fois
            FROM Exercice e JOIN e.seance s
            WHERE s.utilisateur.username = :username AND s.historique = true AND e.definition IS NOT NULL
              AND s.startTime >= :depuis
            GROUP BY e.definition.id
            ORDER BY COUNT(DISTINCT s.id) DESC, MAX(s.startTime) DESC, e.definition.id
            """)
    List<ExercicePratique> findPratiques(@Param("username") String username,
            @Param("depuis") java.time.LocalDateTime depuis);

    // WHY: un record se juge face à tout le passé. Ne lire que la meilleure charge par nombre de répétitions
    // rend quelques dizaines de lignes là où l'historique en compte des milliers.
    @Query("""
            SELECT e.definition.id AS definitionId, s.salleId AS salleId, e.charges AS charges,
                   e.unilateral AS unilateral, serie.nombreReps AS reps, MAX(serie.poids) AS poids
            FROM Serie serie JOIN serie.exercice e JOIN e.seance s
            WHERE s.utilisateur.username = :username AND s.historique = true AND s.startTime < :avant
              AND e.definition.id IN :definitionIds AND serie.poids > 0 AND serie.nombreReps > 0
            GROUP BY e.definition.id, s.salleId, e.charges, e.unilateral, serie.nombreReps
            """)
    List<MeilleureSerie> findMeilleuresSeries(@Param("username") String username,
            @Param("definitionIds") Collection<Long> definitionIds, @Param("avant") java.time.LocalDateTime avant);

    default Optional<Exercice> findLastPerformance(Long utilisateurId, Long definitionId,
            java.time.LocalDateTime since) {
        List<Exercice> results = findRecentHistoricExercisesByDefinition(utilisateurId, definitionId, since);
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }
}
