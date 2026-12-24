package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.model.RepasPrevu;
import org.springframework.data.jpa.repository.Query;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface RepasPrevuRepository extends JpaRepository<RepasPrevu, Long> {

    @Query("select p from RepasPrevu p left join fetch p.aliment left join fetch p.recette where p.utilisateur.id = ?1 order by p.id")
    List<RepasPrevu> deLUtilisateur(Long utilisateurId);

    @Query("""
            select distinct p.utilisateur.username from RepasPrevu p
            where p.jourSemaine = ?1
              and not exists (select c.id from Consommation c where c.utilisateur = p.utilisateur and c.jour = ?2)
            """)
    List<String> athletesSansRienDeNote(DayOfWeek jourSemaine, LocalDate jour);

    Optional<RepasPrevu> findByIdAndUtilisateurId(Long id, Long utilisateurId);

    boolean existsByUtilisateurIdAndCle(Long utilisateurId, String cle);
}
