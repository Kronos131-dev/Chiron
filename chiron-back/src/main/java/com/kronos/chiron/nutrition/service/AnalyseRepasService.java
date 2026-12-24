package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.AnalyseRepasRequest;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.dto.RepasAnalyseDto;
import com.kronos.chiron.nutrition.dto.RepasDecrit;

import java.util.List;

public interface AnalyseRepasService {

    List<LigneAnalyseeDto> analyser(String username, AnalyseRepasRequest demande);

    RepasAnalyseDto observer(String username, RepasDecrit repas);
}
