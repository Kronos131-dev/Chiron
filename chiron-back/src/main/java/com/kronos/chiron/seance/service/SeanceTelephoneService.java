package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.OrdreSeanceDto;
import com.kronos.chiron.seance.dto.OrdreSuiviDto;
import com.kronos.chiron.seance.dto.SeanceOuverteDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;

import java.util.List;
import java.util.Optional;

public interface SeanceTelephoneService {

    void suivre(String username, SeanceTelephoneDto seance);

    List<OrdreSeanceDto> ordresEnAttente(String username, String cle);

    void conclure(String username, Long ordreId, boolean applique);

    void oublier(String username, String cle);

    Optional<SeanceOuverteDto> ouverte(Long utilisateurId);

    List<OrdreSuiviDto> derniersOrdres(Long utilisateurId, String cle);

    Long ordonner(Long utilisateurId, SeanceTelephoneDto seance, List<ActionSeanceDto> actions, String resume);

    void annuler(Long utilisateurId, Long ordreId);
}
