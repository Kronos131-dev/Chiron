package com.kronos.chiron.coach.service;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.tools.Resultat;
import com.kronos.chiron.coach.tools.Tour;

import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface ActionCoachService {

    ActionDto noter(Tour tour, String outil, String empreinte, Resultat resultat);

    Optional<ActionDto> dejaFaite(Tour tour, String empreinte);

    Map<String, List<ActionDto>> parTour(Long utilisateurId, Collection<String> tours);

    ActionDto annuler(Long utilisateurId, Long actionId);

    void purger();
}
