package com.kronos.chiron.seance.persistence;

import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import org.springframework.data.domain.Limit;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

@Repository
public interface SeanceRepository extends JpaRepository<Seance, Long> {

    List<Seance> findByUtilisateurIdAndWeekNumberOrderByStartTimeDesc(Long utilisateurId, int weekNumber);

    // WHY: un programme est rangé dans la même table et n'a pas de fin non plus. Sans le filtre sur
    // « historique », la séance en cours d'un athlète au repos serait son dernier programme.
    Optional<Seance> findFirstByUtilisateurIdAndHistoriqueTrueAndEndTimeIsNullOrderByStartTimeDesc(
            Long utilisateurId);

    default Optional<Seance> findEnCours(Long utilisateurId) {
        return findFirstByUtilisateurIdAndHistoriqueTrueAndEndTimeIsNullOrderByStartTimeDesc(utilisateurId);
    }

    Optional<Seance> findByIdAndUtilisateurIdAndHistoriqueTrue(Long id, Long utilisateurId);

    Optional<Seance> findByUtilisateurIdAndCleEnvoi(Long utilisateurId, String cleEnvoi);

    @EntityGraph(attributePaths = {"exercices", "exercices.definition"})
    List<Seance> findByUtilisateurUsernameAndHistoriqueTrueOrderByStartTimeDesc(String username);

    @EntityGraph(attributePaths = {"exercices", "exercices.definition"})
    @Query("""
            SELECT DISTINCT s FROM Seance s
            WHERE s.historique = true AND s.utilisateur.username = :username
              AND s.startTime >= :debut AND s.startTime < :fin
            ORDER BY s.startTime DESC
            """)
    List<Seance> findJournalEntre(@Param("username") String username, @Param("debut") LocalDateTime debut,
            @Param("fin") LocalDateTime fin);

    @Query("""
            SELECT MIN(s.startTime) AS premiere, MAX(s.startTime) AS derniere FROM Seance s
            WHERE s.historique = true AND s.utilisateur.username = :username
            """)
    BornesDuJournal findBornes(@Param("username") String username);

    @Query("""
            SELECT s.startTime FROM Seance s
            WHERE s.historique = true AND s.startTime IS NOT NULL AND s.utilisateur.username = :username
            """)
    List<LocalDateTime> findDebuts(@Param("username") String username);

    @Query("""
            SELECT s.startTime AS debut, s.endTime AS fin,
                   CASE WHEN s.exercices IS NOT EMPTY AND NOT EXISTS (
                       SELECT e.id FROM Exercice e LEFT JOIN e.definition d
                       WHERE e.seance = s AND d.cardioType IS NULL) THEN true ELSE false END AS duCardio
            FROM Seance s
            WHERE s.historique = true AND s.utilisateur.username = :username
            """)
    List<SeancePassee> findPassees(@Param("username") String username);

    List<Seance> findByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmptyOrderByStartTimeDesc(
            String username, Limit limite);

    int countByUtilisateurUsernameAndHistoriqueTrueAndExercicesIsNotEmpty(String username);

    List<Seance> findByUtilisateurUsernameAndHistoriqueFalseAndPrepareeFalseOrderByDisplayOrderAscStartTimeDesc(
            String username);

    default List<Seance> findProgrammes(String username) {
        return findByUtilisateurUsernameAndHistoriqueFalseAndPrepareeFalseOrderByDisplayOrderAscStartTimeDesc(
                username);
    }

    List<Seance> findByUtilisateurUsernameAndPrepareeTrueOrderByStartTimeDesc(String username);

    @Query("SELECT COUNT(s) FROM Serie s JOIN s.exercice e JOIN e.seance se WHERE se.utilisateur.id = :userId AND se.historique = true AND se.startTime >= :startDate")
    Integer countTotalSeriesForUserSince(@Param("userId") Long userId, @Param("startDate") LocalDateTime startDate);

    @EntityGraph(attributePaths = "exercices")
    @Query("""
            SELECT DISTINCT s FROM Seance s
            WHERE s.historique = true AND s.endTime IS NOT NULL AND s.modeleId IN :modeleIds
            ORDER BY s.startTime ASC
            """)
    List<Seance> findCompletesParModele(@Param("modeleIds") Collection<Long> modeleIds);

    @EntityGraph(attributePaths = "exercices")
    @Query("""
            SELECT DISTINCT s FROM Seance s
            WHERE s.historique = true AND s.endTime IS NOT NULL
              AND s.utilisateur.id = :utilisateurId AND s.id IN :ids
            ORDER BY s.startTime ASC
            """)
    List<Seance> findCompletesDeLUtilisateur(@Param("utilisateurId") Long utilisateurId,
            @Param("ids") Collection<Long> ids);

    @Query("""
            SELECT s.id FROM Seance s
            WHERE s.historique = true AND s.endTime IS NOT NULL AND s.exercices IS NOT EMPTY
              AND s.modeleId IN :modeleIds
            """)
    List<Long> findIdsCompletesParModele(@Param("modeleIds") Collection<Long> modeleIds);

    @Query("""
            SELECT s.modeleId AS modeleId, s.titre AS titre, s.startTime AS startTime FROM Seance s
            WHERE s.historique = true AND s.startTime IS NOT NULL AND s.exercices IS NOT EMPTY
              AND s.utilisateur.username = :username
            ORDER BY s.startTime DESC
            """)
    List<SeanceFaite> findFaites(@Param("username") String username, Limit limite);

    @EntityGraph(attributePaths = {"exercices", "exercices.definition"})
    @Query("""
            SELECT DISTINCT s FROM Seance s
            WHERE s.historique = true AND s.startTime >= :depuis AND s.utilisateur.username = :username
            """)
    List<Seance> findFaitesDepuis(@Param("username") String username, @Param("depuis") LocalDateTime depuis);

    @EntityGraph(attributePaths = {"exercices", "exercices.definition"})
    @Query("""
            SELECT DISTINCT s FROM Seance s
            WHERE s.historique = true AND s.exercices IS NOT EMPTY AND s.utilisateur.username = :username
              AND s.startTime >= :debut AND s.startTime < :fin
            ORDER BY s.startTime DESC
            """)
    List<Seance> findFaitesEntre(@Param("username") String username, @Param("debut") LocalDateTime debut,
            @Param("fin") LocalDateTime fin);

    @Query("""
            SELECT s.startTime AS debut, s.endTime AS fin,
                   (SELECT COUNT(e) FROM Exercice e LEFT JOIN e.definition d
                    WHERE e.seance = s AND d.cardioType IS NULL) AS exercicesDeMusculation
            FROM Seance s
            WHERE s.historique = true AND s.endTime IS NOT NULL AND s.exercices IS NOT EMPTY
              AND s.utilisateur.username = :username
            """)
    List<DureeFaite> findDurees(@Param("username") String username);

    @Query("""
            SELECT e.definition.id AS definitionId, MIN(s.startTime) AS premiereFois FROM Exercice e JOIN e.seance s
            WHERE s.historique = true AND s.startTime IS NOT NULL AND s.utilisateur.username = :username
              AND e.definition.id IN :definitionIds
            GROUP BY e.definition.id
            """)
    List<PremiereFois> findPremieresFois(@Param("username") String username,
            @Param("definitionIds") Collection<Long> definitionIds);

    @Query("""
            SELECT serie FROM Serie serie
            WHERE serie.id = :serieId AND serie.exercice.seance.utilisateur.id = :utilisateurId
            """)
    Optional<Serie> findSerie(@Param("utilisateurId") Long utilisateurId, @Param("serieId") Long serieId);

    @Query("""
            SELECT s.id AS id, s.titre AS titre FROM Seance s
            WHERE s.historique = true AND s.endTime IS NOT NULL AND s.exercices IS NOT EMPTY
              AND s.modeleId IS NULL AND s.utilisateur.id = :utilisateurId
            """)
    List<SeanceTitre> findTitresCompletesSansModele(@Param("utilisateurId") Long utilisateurId);

    @Query("""
            SELECT s.salleId AS salleId, CAST(COUNT(s) AS integer) AS seances, MAX(s.startTime) AS derniereFois
            FROM Seance s
            WHERE s.historique = true AND s.salleId IS NOT NULL AND s.utilisateur.id = :utilisateurId
            GROUP BY s.salleId
            """)
    List<FrequentationDeSalle> findFrequentations(@Param("utilisateurId") Long utilisateurId);

    @Query("""
            SELECT s.salleId FROM Seance s
            WHERE s.historique = true AND s.salleId IS NOT NULL AND s.utilisateur.id = :utilisateurId
            ORDER BY s.startTime DESC
            """)
    List<Long> findSallesRecentes(@Param("utilisateurId") Long utilisateurId, Limit limite);

    @Query("""
            SELECT COUNT(s) FROM Seance s
            WHERE s.historique = true AND s.salleId IS NULL AND s.utilisateur.id = :utilisateurId
              AND EXISTS (SELECT e.id FROM Exercice e LEFT JOIN e.definition d WHERE e.seance = s
                          AND (d.cardioType IS NULL OR d.cardioType <> COURSE_EXTERIEUR))
            """)
    int compterSansSalle(@Param("utilisateurId") Long utilisateurId);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Seance s SET s.salleId = :salleId
            WHERE s.historique = true AND s.salleId IS NULL AND s.utilisateur.id = :utilisateurId
              AND EXISTS (SELECT e.id FROM Exercice e LEFT JOIN e.definition d WHERE e.seance = s
                          AND (d.cardioType IS NULL OR d.cardioType <> COURSE_EXTERIEUR))
            """)
    int rattacherSansSalle(@Param("utilisateurId") Long utilisateurId, @Param("salleId") Long salleId);

    @Query("""
            SELECT DISTINCT e.definition.id FROM Exercice e JOIN e.seance s
            WHERE s.historique = true AND s.salleId = :salleId AND e.definition IS NOT NULL
            """)
    List<Long> findDefinitionsFaitesDans(@Param("salleId") Long salleId);

    // WHY: le push vers Google Health tourne en @Async, donc sans session Hibernate : lire
    // seance.getUtilisateur().getUsername() y déclenche une LazyInitializationException. Cette
    // projection rend le nom sans jamais initialiser le proxy.
    @Query("SELECT se.utilisateur.username FROM Seance se WHERE se.id = :seanceId")
    Optional<String> findUsernameBySeanceId(@Param("seanceId") Long seanceId);
}
