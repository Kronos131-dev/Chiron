package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.model.Recette;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RecetteRepository extends JpaRepository<Recette, Long> {

    @Query("select distinct r from Recette r left join fetch r.ingredients i left join fetch i.aliment where r.utilisateur.id = ?1 order by r.nom")
    List<Recette> deLUtilisateur(Long utilisateurId);

    Optional<Recette> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    Optional<Recette> findByUtilisateurIdAndCle(Long utilisateurId, String cle);
}
