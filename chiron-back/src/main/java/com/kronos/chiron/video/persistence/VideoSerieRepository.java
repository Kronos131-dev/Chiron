package com.kronos.chiron.video.persistence;

import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.video.model.EtatVideo;
import com.kronos.chiron.video.model.VideoSerie;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

public interface VideoSerieRepository extends JpaRepository<VideoSerie, Long> {

    Optional<VideoSerie> findByUtilisateurIdAndCle(Long utilisateurId, UUID cle);

    Optional<VideoSerie> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    List<VideoSerie> findByUtilisateurIdOrderByIdDesc(Long utilisateurId);

    List<VideoSerie> findByEtatAndCreeLeBefore(EtatVideo etat, LocalDateTime limite);

    @Query("SELECT v.id FROM VideoSerie v")
    Set<Long> findTousLesNumeros();

    @Query("""
            SELECT v FROM VideoSerie v
            WHERE v.creeLe < :limite AND NOT EXISTS (
                SELECT s.id FROM Serie s
                WHERE s.videoCle = v.cle AND s.exercice.seance.utilisateur.id = v.utilisateurId)
            """)
    List<VideoSerie> findSansSerieAvant(@Param("limite") LocalDateTime limite);

    @Query("""
            SELECT s FROM Serie s JOIN FETCH s.exercice e JOIN FETCH e.seance seance LEFT JOIN FETCH e.definition
            WHERE seance.utilisateur.id = :utilisateurId AND s.videoCle IN :cles
            """)
    List<Serie> findSeriesFilmees(@Param("utilisateurId") Long utilisateurId, @Param("cles") Collection<UUID> cles);

    @Modifying(flushAutomatically = true, clearAutomatically = true)
    @Query("""
            UPDATE Serie s SET s.videoCle = NULL
            WHERE s.videoCle = :cle AND s.exercice.id IN (
                SELECT e.id FROM Exercice e WHERE e.seance.utilisateur.id = :utilisateurId)
            """)
    void detacher(@Param("utilisateurId") Long utilisateurId, @Param("cle") UUID cle);
}
