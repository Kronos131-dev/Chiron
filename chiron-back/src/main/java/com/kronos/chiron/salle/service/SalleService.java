package com.kronos.chiron.salle.service;

import com.kronos.chiron.salle.dto.MesSallesDto;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.seance.model.Seance;

import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface SalleService {

    MesSallesDto lire(String username);

    SalleDto creer(String username, String nom);

    SalleDto renommer(String username, Long salleId, String nom);

    void supprimer(String username, Long salleId);

    SalleDto ranger(String username, Long salleId, List<SalleExerciceDto> exercices);

    SalleDto retirer(String username, Long salleId, Long definitionId);

    SalleDto remettre(String username, Long salleId, List<SalleExerciceDto> exercices);

    SalleDto rattacherLesAnciennesSeances(String username, Long salleId);

    void situer(String username, Long seanceId, Long salleId);

    Optional<SalleDto> nommee(String username, String nom);

    Map<Long, String> noms(Long utilisateurId);

    Optional<Long> sienne(Long utilisateurId, Long salleId);

    void completerAvec(Seance seance);
}
