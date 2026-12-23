package com.kronos.chiron.nutrition.dto;

import java.util.List;

public record AjoutDto(JourneeDto journee, List<Long> ajoutees) {
}
