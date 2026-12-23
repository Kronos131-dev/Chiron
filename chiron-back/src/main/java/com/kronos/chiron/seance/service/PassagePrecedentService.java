package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import java.util.Optional;

public interface PassagePrecedentService {

    Optional<PassagePrecedentDto> dernierPassage(String username, Long definitionId);
}
