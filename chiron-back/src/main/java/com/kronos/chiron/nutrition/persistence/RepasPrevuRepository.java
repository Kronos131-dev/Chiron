package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.model.RepasPrevu;
import org.springframework.data.jpa.repository.Query;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepasPrevuRepository extends JpaRepository<RepasPrevu, Long> {

    @Query("select p from RepasPrevu p left join fetch p.aliment left join fetch p.recette where p.utilisateur.id = ?1 order by p.id")
    List<RepasPrevu> deLUtilisateur(Long utilisateurId);

    Optional<RepasPrevu> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    boolean existsByUtilisateurIdAndCle(Long utilisateurId, String cle);
}
