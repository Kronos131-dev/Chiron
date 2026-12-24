package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.AlimentRecentDto;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public interface AlimentService {

    List<AlimentDto> chercher(String username, String q);

    List<AlimentDto> chercherDesMarques(String q);

    Optional<Aliment> produitDeMarque(String nom, double kcalAttendues);

    AlimentDto parCodeBarres(String code);

    List<AlimentRecentDto> recents(String username, MomentRepas moment);

    AlimentDto creer(String username, NouvelAlimentRequest demande);

    void archiver(String username, Long id);

    Map<Long, Aliment> charger(Long utilisateurId, Collection<Long> ids);
}
