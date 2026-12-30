package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.dto.MachineReconnueDto;
import com.kronos.chiron.seance.dto.MachineRequest;

public interface MachineService {

    MachineReconnueDto reconnaitre(String username, MachineRequest demande);
}
