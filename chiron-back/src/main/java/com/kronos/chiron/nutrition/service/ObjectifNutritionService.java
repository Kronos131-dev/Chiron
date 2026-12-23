package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionDto;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionRequest;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import java.time.LocalDate;
import java.util.function.Function;

public interface ObjectifNutritionService {

    ObjectifNutritionDto lire(String username);

    ObjectifNutritionDto definir(String username, ObjectifNutritionRequest demande);

    void recalculer(Utilisateur utilisateur);

    Function<LocalDate, MacrosDto> cibles(Utilisateur utilisateur);
}
