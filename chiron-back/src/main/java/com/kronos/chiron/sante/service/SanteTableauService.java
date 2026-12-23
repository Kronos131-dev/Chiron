package com.kronos.chiron.sante.service;

import com.kronos.chiron.sante.dto.SanteCarteDto;
import com.kronos.chiron.sante.dto.SantePreparationJourDto;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.util.List;

public interface SanteTableauService {

    List<SanteCarteDto> getDisposition(Utilisateur utilisateur);

    List<SanteCarteDto> enregistrerDisposition(Utilisateur utilisateur, List<SanteCarteDto> cartes);

    List<SantePreparationJourDto> getPreparations(Utilisateur utilisateur, int jours);
}
