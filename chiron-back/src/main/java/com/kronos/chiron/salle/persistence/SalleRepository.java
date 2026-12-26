package com.kronos.chiron.salle.persistence;

import com.kronos.chiron.salle.model.Salle;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SalleRepository extends JpaRepository<Salle, Long> {

    List<Salle> findByUtilisateurIdOrderByCreeLeDesc(Long utilisateurId);

    Optional<Salle> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    boolean existsByIdAndUtilisateurId(Long id, Long utilisateurId);
}
