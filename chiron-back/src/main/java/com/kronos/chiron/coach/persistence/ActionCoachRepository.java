package com.kronos.chiron.coach.persistence;

import com.kronos.chiron.coach.model.ActionCoach;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Optional;

public interface ActionCoachRepository extends JpaRepository<ActionCoach, Long> {

    Optional<ActionCoach> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    Optional<ActionCoach> findFirstByUtilisateurIdAndTourAndEmpreinteAndAnnuleeLeIsNull(Long utilisateurId,
            String tour, String empreinte);

    Optional<ActionCoach> findFirstByUtilisateurIdAndEmpreinteAndCreeLeAfterAndAnnuleeLeIsNullOrderByCreeLeDesc(
            Long utilisateurId, String empreinte, LocalDateTime depuis);

    List<ActionCoach> findByUtilisateurIdAndTourInOrderByIdAsc(Long utilisateurId, Collection<String> tours);

    @Modifying
    @Query("DELETE FROM ActionCoach a WHERE a.creeLe < :avant")
    int purger(@Param("avant") LocalDateTime avant);
}
