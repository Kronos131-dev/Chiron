package com.kronos.chiron.nutrition.dto;

import java.time.LocalDate;

public record BilanDuJourDto(LocalDate jour, MacrosDto total, MacrosDto objectif) {
}
