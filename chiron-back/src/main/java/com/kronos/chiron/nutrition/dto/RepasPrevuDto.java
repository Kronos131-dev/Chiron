package com.kronos.chiron.nutrition.dto;

import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import java.time.DayOfWeek;

public record RepasPrevuDto(Long id, DayOfWeek jourSemaine, MomentRepas moment, String nom, AlimentDto aliment,
        Long recetteId, Double quantiteG, UniteMenagere unite, double quantite, MacrosDto macros) {
}
