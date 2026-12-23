package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.RepasPrevuDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuRequest;
import java.time.DayOfWeek;
import java.util.List;

public interface SemaineTypeService {

    List<RepasPrevuDto> lister(String username);

    List<RepasPrevuDto> duJour(Long utilisateurId, DayOfWeek jour);

    RepasPrevuDto ajouter(String username, RepasPrevuRequest demande);

    void supprimer(String username, Long id);
}
