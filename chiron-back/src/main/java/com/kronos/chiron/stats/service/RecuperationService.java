package com.kronos.chiron.stats.service;

import com.kronos.chiron.stats.dto.MuscleRecuperationDto;

import java.util.List;

public interface RecuperationService {

    List<MuscleRecuperationDto> getRecuperation(String username);
}
