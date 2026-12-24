package com.kronos.chiron.stats.service;

import com.kronos.chiron.stats.dto.BilanHebdoDto;
import com.kronos.chiron.stats.dto.ComparaisonHebdoDto;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.time.LocalDate;
import java.util.List;

public interface BilanHebdoService {

    List<BilanHebdoDto> semaines(Utilisateur athlete, LocalDate dernierJour, int nbSemaines);

    ComparaisonHebdoDto comparer(Utilisateur athlete, LocalDate semaine);
}
