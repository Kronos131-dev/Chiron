package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.CopieRequest;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.LigneRetireeDto;
import com.kronos.chiron.nutrition.dto.ModificationConsommationRequest;
import com.kronos.chiron.nutrition.dto.NoterPrevusRequest;
import com.kronos.chiron.nutrition.dto.NutrimentDto;
import java.time.LocalDate;
import java.util.List;
import java.util.Optional;

public interface JournalAlimentaireService {

    JourneeDto journee(String username, LocalDate jour);

    AjoutDto ajouter(String username, AjoutRepasRequest demande);

    Optional<AjoutDto> dejaAjoute(String username, LocalDate jour, String cle);

    Optional<AjoutDto> dejaAjoute(String username, String cle);

    AjoutDto remplacer(String username, List<Long> ids, AjoutRepasRequest demande);

    AjoutDto copier(String username, CopieRequest demande);

    AjoutDto noterLesPrevus(String username, LocalDate jour, NoterPrevusRequest demande);

    long reprendreLePlanning(String username, LocalDate jusquAu);

    JourneeDto modifier(String username, Long id, ModificationConsommationRequest demande);

    JourneeDto supprimer(String username, LocalDate jour, List<Long> ids);

    JourneeDto remettre(String username, LocalDate jour, List<LigneRetireeDto> lignes);

    List<BilanDuJourDto> bilans(String username, LocalDate debut, LocalDate fin);

    List<NutrimentDto> micronutriments(String username, LocalDate jour);
}
