package com.kronos.chiron.sante.persistence;

import com.kronos.chiron.sante.model.SanteSommeil;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface SanteSommeilRepository extends JpaRepository<SanteSommeil, Long> {

    Optional<SanteSommeil> findByUtilisateurAndDebut(Utilisateur utilisateur, LocalDateTime debut);

    List<SanteSommeil> findByUtilisateurAndDateBetweenOrderByDebutAsc(Utilisateur utilisateur, LocalDate from,
            LocalDate to);

    Optional<SanteSommeil> findFirstByUtilisateurAndDateOrderByFinDesc(Utilisateur utilisateur, LocalDate date);

    Optional<SanteSommeil> findFirstByUtilisateurAndDateAndSiesteFalseOrderByMinutesEndormiDesc(
            Utilisateur utilisateur, LocalDate date);

    @Modifying(flushAutomatically = true)
    @Query("delete from SanteSommeil d where d.utilisateur = :utilisateur")
    void effacerTout(@Param("utilisateur") Utilisateur utilisateur);
}
