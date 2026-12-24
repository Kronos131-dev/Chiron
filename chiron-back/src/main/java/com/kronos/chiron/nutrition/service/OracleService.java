package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.OracleRequest;
import com.kronos.chiron.nutrition.dto.RepasNoteDto;

public interface OracleService {

    RepasNoteDto noter(String username, OracleRequest demande);
}
