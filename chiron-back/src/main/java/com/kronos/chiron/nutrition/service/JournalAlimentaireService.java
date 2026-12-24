package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.CopieRequest;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.LigneRetireeDto;
import com.kronos.chiron.nutrition.dto.ModificationConsommationRequest;
import com.kronos.chiron.nutrition.dto.NutrimentDto;
import java.time.LocalDate;
import java.util.List;

public interface JournalAlimentaireService {

    JourneeDto journee(String username, LocalDate jour);

    AjoutDto ajouter(String username, AjoutRepasRequest demande);

    AjoutDto copier(String username, CopieRequest demande);

    JourneeDto modifier(String username, Long id, ModificationConsommationRequest demande);

    JourneeDto supprimer(String username, LocalDate jour, List<Long> ids);

    JourneeDto remettre(String username, LocalDate jour, List<LigneRetireeDto> lignes);

    List<BilanDuJourDto> bilans(String username, LocalDate debut, LocalDate fin);

    List<NutrimentDto> micronutriments(String username, LocalDate jour);
}
