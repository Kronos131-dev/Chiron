package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.model.Consommation;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.domain.Pageable;
import java.time.LocalDate;
import java.util.Collection;
import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ConsommationRepository extends JpaRepository<Consommation, Long> {

    @Query("select c from Consommation c join fetch c.aliment where c.utilisateur.id = ?1 and c.jour = ?2 order by c.id")
    List<Consommation> duJour(Long utilisateurId, LocalDate jour);

    @Query("select c from Consommation c join fetch c.aliment where c.utilisateur.id = ?1 order by c.jour desc, c.id desc")
    List<Consommation> dernieres(Long utilisateurId, Pageable page);

    @Query("""
            select c.jour as jour, sum(c.quantiteG * a.kcal) / 100 as kcal, sum(c.quantiteG * a.proteines) / 100 as proteines,
                   sum(c.quantiteG * a.glucides) / 100 as glucides, sum(c.quantiteG * a.lipides) / 100 as lipides,
                   sum(c.quantiteG * a.fibres) / 100 as fibres
            from Consommation c join c.aliment a
            where c.utilisateur.id = ?1 and c.jour between ?2 and ?3
            group by c.jour order by c.jour
            """)
    List<TotalDuJour> totauxParJour(Long utilisateurId, LocalDate debut, LocalDate fin);

    List<Consommation> findByUtilisateurIdAndIdIn(Long utilisateurId, Collection<Long> ids);

    List<Consommation> findByUtilisateurIdAndCleIn(Long utilisateurId, Collection<String> cles);

    interface TotalDuJour {
        LocalDate getJour();

        double getKcal();

        double getProteines();

        double getGlucides();

        double getLipides();

        Double getFibres();
    }
}
