package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.model.ObjectifNutrition;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface ObjectifNutritionRepository extends JpaRepository<ObjectifNutrition, Long> {

    Optional<ObjectifNutrition> findFirstByUtilisateurIdAndDepuisLessThanEqualOrderByDepuisDesc(Long utilisateurId,
            LocalDate jour);

    Optional<ObjectifNutrition> findFirstByUtilisateurIdOrderByDepuisAsc(Long utilisateurId);

    Optional<ObjectifNutrition> findByUtilisateurIdAndDepuis(Long utilisateurId, LocalDate depuis);

    List<ObjectifNutrition> findByUtilisateurIdOrderByDepuisAsc(Long utilisateurId);
}
