package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.dto.DureeSeanceDto;
import com.kronos.chiron.seance.model.Seance;

import java.util.Collection;
import java.util.Map;

public interface DureeCompteeService {

    Map<Long, DureeSeanceDto> parSeance(String username, Collection<Seance> faites);
}
