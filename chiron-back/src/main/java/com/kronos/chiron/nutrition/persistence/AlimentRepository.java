package com.kronos.chiron.nutrition.persistence;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.SourceAliment;
import java.util.List;
import java.util.Optional;
import org.springframework.data.jpa.repository.JpaRepository;

public interface AlimentRepository extends JpaRepository<Aliment, Long> {

    List<Aliment> findByProprietaireIsNullAndArchiveFalse();

    List<Aliment> findBySourceAndArchiveFalseOrderById(SourceAliment source);

    List<Aliment> findByProprietaireIdAndArchiveFalse(Long proprietaireId);

    Optional<Aliment> findBySourceAndCodeExterneAndProprietaireIsNull(SourceAliment source, String codeExterne);

    Optional<Aliment> findByProprietaireIdAndSourceAndCodeExterne(Long proprietaireId, SourceAliment source,
            String codeExterne);

    Optional<Aliment> findFirstBySourceAndNomIgnoreCase(SourceAliment source, String nom);

    List<Aliment> findByProprietaireIdAndSourceAndNomIgnoreCaseAndArchiveFalse(Long proprietaireId,
            SourceAliment source, String nom);
}
