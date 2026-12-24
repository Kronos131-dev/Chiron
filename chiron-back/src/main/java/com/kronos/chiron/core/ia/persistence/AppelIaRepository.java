package com.kronos.chiron.core.ia.persistence;

import com.kronos.chiron.core.ia.model.AppelIa;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;

public interface AppelIaRepository extends JpaRepository<AppelIa, Long> {

    @Query("""
            select new com.kronos.chiron.core.ia.persistence.ConsommationIa(count(a), coalesce(sum(a.coutUsd), 0))
            from AppelIa a where a.utilisateurId = :utilisateurId and a.creeLe >= :depuis""")
    ConsommationIa consommation(@Param("utilisateurId") Long utilisateurId, @Param("depuis") LocalDateTime depuis);

    @Modifying
    @Query("delete from AppelIa a where a.creeLe < :avant")
    int purger(@Param("avant") LocalDateTime avant);
}
