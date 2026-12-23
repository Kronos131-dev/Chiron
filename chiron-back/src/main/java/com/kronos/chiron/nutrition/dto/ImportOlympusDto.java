package com.kronos.chiron.nutrition.dto;

import java.time.LocalDateTime;

public record ImportOlympusDto(boolean disponible, String pseudo, LocalDateTime importeLe) {
}
