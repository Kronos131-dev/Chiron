package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.model.Pesee;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface PeseeRepository extends JpaRepository<Pesee, Long> {

    Optional<Pesee> findByUtilisateurIdAndJour(Long utilisateurId, LocalDate jour);

    Optional<Pesee> findFirstByUtilisateurIdOrderByJourDesc(Long utilisateurId);

    List<Pesee> findByUtilisateurIdAndJourBetweenOrderByJour(Long utilisateurId, LocalDate debut, LocalDate fin);
}
