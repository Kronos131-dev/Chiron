package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.OracleRequest;
import com.kronos.chiron.nutrition.dto.RepasNoteDto;

import java.util.Optional;

public interface OracleService {

    RepasNoteDto noter(String username, OracleRequest demande);

    Optional<RepasNoteDto> dejaNote(String username, String cle);
}
