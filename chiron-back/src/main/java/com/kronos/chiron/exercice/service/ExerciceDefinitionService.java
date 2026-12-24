package com.kronos.chiron.exercice.service;

import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import org.springframework.core.io.Resource;

import java.util.List;

public interface ExerciceDefinitionService {

    List<ExerciceDefinitionDto> search(String q, String muscle, String equipement, String difficulte);

    List<ExerciceCatalogueDto> catalogue();

    List<ExerciceDefinitionDto> fiches();

    ExerciceDefinitionDto getById(Long id);

    Resource streamImage(Long id, int index, Integer largeur);
}
