package com.kronos.chiron.seance.persistence;

import com.kronos.chiron.seance.model.Exercice;
import org.springframework.data.domain.Limit;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ExerciceRepository extends JpaRepository<Exercice, Long> {

    // WHY: une séance garde le nom porté par l'exercice le jour où elle a été faite. La fusion de la
    // bibliothèque a renommé des fiches : sans passer par la fiche et ses alias, l'historique
    // paraîtrait vide sous le nouveau nom.
    String HISTORIQUE_D_UN_EXERCICE = """
            SELECT e FROM Exercice e JOIN e.seance s
            WHERE s.utilisateur.id = :utilisateurId AND s.historique = true
            AND (LOWER(e.nom) LIKE LOWER(CONCAT('%', :nomExercice, '%'))
                OR e.definition.id IN (SELECT d.id FROM ExerciceDefinition d LEFT JOIN d.alias a
                    WHERE LOWER(d.nomFr) = LOWER(:nomExercice) OR LOWER(d.nomEn) = LOWER(:nomExercice)
                    OR LOWER(a) = LOWER(:nomExercice)))
            ORDER BY COALESCE(e.startTime, s.startTime) DESC
            """;

    @Query("SELECT e FROM Exercice e JOIN e.seance s WHERE s.utilisateur.id = :utilisateurId AND LOWER(e.nom) LIKE LOWER(CONCAT('%', :nomExercice, '%')) ORDER BY COALESCE(e.startTime, s.startTime) DESC")
    List<Exercice> findAllBySeanceUtilisateurIdAndNomContainingIgnoreCaseOrderByStartTimeDesc(
            @Param("utilisateurId") Long utilisateurId, @Param("nomExercice") String nomExercice);

    @Query("SELECT e FROM Exercice e JOIN e.seance s WHERE s.utilisateur.id = :utilisateurId AND LOWER(e.nom) LIKE LOWER(CONCAT('%', :nomExercice, '%')) ORDER BY COALESCE(e.startTime, s.startTime) DESC")
    List<Exercice> findTopBySeanceUtilisateurIdAndNomContainingIgnoreCase(@Param("utilisateurId") Long utilisateurId,
            @Param("nomExercice") String nomExercice, Pageable pageable);

    default Optional<Exercice> findFirstBySeanceUtilisateurIdAndNomContainingIgnoreCaseOrderByStartTimeDesc(
            Long utilisateurId, String nomExercice) {
        List<Exercice> results = findTopBySeanceUtilisateurIdAndNomContainingIgnoreCase(utilisateurId, nomExercice,
                PageRequest.of(0, 1));
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }

    @Query(HISTORIQUE_D_UN_EXERCICE)
    List<Exercice> findAllHistoricExercises(@Param("utilisateurId") Long utilisateurId,
            @Param("nomExercice") String nomExercice);

    @Query(HISTORIQUE_D_UN_EXERCICE)
    List<Exercice> findTopHistoricExercises(@Param("utilisateurId") Long utilisateurId,
            @Param("nomExercice") String nomExercice, Pageable pageable);

    default Optional<Exercice> findFirstHistoricExercise(Long utilisateurId, String nomExercice) {
        List<Exercice> results = findTopHistoricExercises(utilisateurId, nomExercice, PageRequest.of(0, 1));
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }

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

    @Query("SELECT e.definition.id FROM Exercice e JOIN e.seance s WHERE s.utilisateur.username = :username "
            + "AND s.historique = true AND e.definition IS NOT NULL AND s.startTime >= :depuis "
            + "GROUP BY e.definition.id ORDER BY COUNT(e) DESC, e.definition.id")
    List<Long> findHabitudes(@Param("username") String username, @Param("depuis") java.time.LocalDateTime depuis,
            Limit limite);

    default Optional<Exercice> findLastPerformance(Long utilisateurId, Long definitionId,
            java.time.LocalDateTime since) {
        List<Exercice> results = findRecentHistoricExercisesByDefinition(utilisateurId, definitionId, since);
        return results.isEmpty() ? Optional.empty() : Optional.of(results.get(0));
    }
}
