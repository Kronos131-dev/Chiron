package com.kronos.chiron.sante.persistence;

import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.SourceActivite;
import com.kronos.chiron.sante.model.StatutEnrichissement;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SanteActiviteRepository extends JpaRepository<SanteActivite, Long> {

    Optional<SanteActivite> findBySeanceId(Long seanceId);

    List<SanteActivite> findByUtilisateurAndSource(Utilisateur utilisateur, SourceActivite source);

    List<SanteActivite> findBySeanceIdIn(List<Long> seanceIds);

    List<SanteActivite> findByUtilisateurAndStartTimeBetweenOrderByStartTimeDesc(Utilisateur utilisateur,
            LocalDateTime from, LocalDateTime to);

    List<SanteActivite> findByStatutEnrichissementAndProchaineTentativeAtLessThanEqual(
            StatutEnrichissement statut, LocalDateTime maintenant);

    Optional<SanteActivite> findByUtilisateurAndStartTimeAndSource(Utilisateur utilisateur, LocalDateTime startTime,
            SourceActivite source);

    Optional<SanteActivite> findFirstByUtilisateurAndSourceAndStartTimeLessThanAndEndTimeGreaterThan(
            Utilisateur utilisateur, SourceActivite source, LocalDateTime endTimeExclusive,
            LocalDateTime startTimeExclusive);

    List<SanteActivite> findByUtilisateurAndStatutEnrichissementAndEndTimeBetweenOrderByEndTimeDesc(
            Utilisateur utilisateur, StatutEnrichissement statut, LocalDateTime from, LocalDateTime to);

    List<SanteActivite> findByUtilisateurAndSourceAndStartTimeBetweenOrderByStartTimeAsc(Utilisateur utilisateur,
            SourceActivite source, LocalDateTime from, LocalDateTime to);

    List<SanteActivite> findByUtilisateurAndSourceAndStartTimeGreaterThanEqualAndEndTimeLessThanEqual(
            Utilisateur utilisateur, SourceActivite source, LocalDateTime startTimeInclusive,
            LocalDateTime endTimeInclusive);

    @Modifying(flushAutomatically = true)
    @Query("delete from SanteActivite d where d.utilisateur = :utilisateur and d.source = com.kronos.chiron.sante.model.SourceActivite.GOOGLE_DETECTE")
    void effacerCellesDeGoogle(@Param("utilisateur") Utilisateur utilisateur);
}
