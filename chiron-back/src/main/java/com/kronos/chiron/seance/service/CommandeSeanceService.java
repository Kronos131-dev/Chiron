package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.dto.CommandeSeanceDto;
import com.kronos.chiron.seance.dto.CommandeSeanceRequest;

public interface CommandeSeanceService {

    CommandeSeanceDto comprendre(String username, CommandeSeanceRequest demande);
}
