package com.kronos.chiron.noctua.persistence;

import com.kronos.chiron.noctua.model.NoctuaBriefing;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

public interface NoctuaBriefingRepository extends JpaRepository<NoctuaBriefing, Long> {

    List<NoctuaBriefing> findByUtilisateurAndCreatedAtGreaterThanEqualOrderByCreatedAtDesc(Utilisateur utilisateur,
            LocalDateTime depuis);

    Optional<NoctuaBriefing> findByIdAndUtilisateur(Long id, Utilisateur utilisateur);

    Optional<NoctuaBriefing> findByUtilisateurAndCleDeclencheur(Utilisateur utilisateur, String cleDeclencheur);

    boolean existsByUtilisateurAndCleDeclencheur(Utilisateur utilisateur, String cleDeclencheur);

    long countByUtilisateurAndLuFalse(Utilisateur utilisateur);

    @Modifying(flushAutomatically = true)
    @Query("delete from NoctuaBriefing d where d.utilisateur = :utilisateur")
    void effacerTout(@Param("utilisateur") Utilisateur utilisateur);
}
