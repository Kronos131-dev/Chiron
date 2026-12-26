package com.kronos.chiron.salle.dto;

import java.util.List;

public record MesSallesDto(List<SalleDto> salles, int seancesSansSalle, Long habituelle) {
}
