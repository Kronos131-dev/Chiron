package com.kronos.chiron.sante.persistence;

import com.kronos.chiron.sante.model.SanteCarte;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;

public interface SanteCarteRepository extends JpaRepository<SanteCarte, Long> {

    List<SanteCarte> findByUtilisateurOrderByRangAsc(Utilisateur utilisateur);

    @Modifying(flushAutomatically = true)
    @Query("delete from SanteCarte c where c.utilisateur = :utilisateur")
    void effacerTout(@Param("utilisateur") Utilisateur utilisateur);
}
