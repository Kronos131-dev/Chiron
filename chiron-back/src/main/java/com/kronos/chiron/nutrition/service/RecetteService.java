package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.RecetteDto;
import com.kronos.chiron.nutrition.dto.RecetteRequest;
import java.util.List;

public interface RecetteService {

    List<RecetteDto> lister(String username);

    RecetteDto creer(String username, RecetteRequest demande);

    RecetteDto modifier(String username, Long id, RecetteRequest demande);

    void supprimer(String username, Long id);
}
