package com.kronos.chiron.seance.persistence;

import com.kronos.chiron.seance.model.EtatOrdre;
import com.kronos.chiron.seance.model.OrdreSeance;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;

import java.util.List;
import java.util.Optional;

public interface OrdreSeanceRepository extends JpaRepository<OrdreSeance, Long> {

    List<OrdreSeance> findByUtilisateurIdAndCleAndEtatOrderById(Long utilisateurId, String cle, EtatOrdre etat);

    List<OrdreSeance> findByUtilisateurIdAndCleOrderById(Long utilisateurId, String cle);

    Optional<OrdreSeance> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    @Modifying
    @Query("DELETE FROM OrdreSeance o WHERE o.utilisateurId = :utilisateurId AND o.cle = :cle")
    void oublier(Long utilisateurId, String cle);

    @Modifying
    @Query("DELETE FROM OrdreSeance o WHERE o.utilisateurId = :utilisateurId AND o.cle <> :cle")
    void oublierLesAutres(Long utilisateurId, String cle);
}
