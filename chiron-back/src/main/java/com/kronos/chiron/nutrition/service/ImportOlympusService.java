package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.ImportOlympusDto;

public interface ImportOlympusService {

    ImportOlympusDto etat(String username);

    ImportOlympusDto importer(String username);

    ImportOlympusDto rattacherEtImporter(String username, String pseudo, String motDePasse);
}
