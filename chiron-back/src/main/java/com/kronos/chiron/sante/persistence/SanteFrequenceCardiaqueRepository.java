package com.kronos.chiron.sante.persistence;

import com.kronos.chiron.sante.model.SanteFrequenceCardiaque;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.repository.query.Param;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.jpa.repository.Modifying;

import java.time.LocalDateTime;
import java.util.List;

public interface SanteFrequenceCardiaqueRepository extends JpaRepository<SanteFrequenceCardiaque, Long> {

    List<SanteFrequenceCardiaque> findByUtilisateurAndHorodatageBetweenOrderByHorodatageAsc(Utilisateur utilisateur,
            LocalDateTime from, LocalDateTime to);

    @Modifying(flushAutomatically = true)
    @Query("delete from SanteFrequenceCardiaque d where d.utilisateur = :utilisateur")
    void effacerTout(@Param("utilisateur") Utilisateur utilisateur);
}
