package com.kronos.chiron.sante.service.impl;

import com.kronos.chiron.noctua.persistence.NoctuaBriefingRepository;
import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.SourceActivite;
import com.kronos.chiron.sante.model.StatutEnrichissement;
import com.kronos.chiron.sante.persistence.SanteActiviteRepository;
import com.kronos.chiron.sante.persistence.SanteFrequenceCardiaqueRepository;
import com.kronos.chiron.sante.persistence.SanteJourRepository;
import com.kronos.chiron.sante.persistence.SanteSommeilRepository;
import com.kronos.chiron.sante.persistence.SanteSyncStateRepository;
import com.kronos.chiron.sante.service.CaloriesSeanceService;
import com.kronos.chiron.sante.service.SanteEffacementService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class SanteEffacementServiceImpl implements SanteEffacementService {

    private final SanteActiviteRepository santeActiviteRepository;
    private final SanteFrequenceCardiaqueRepository santeFrequenceCardiaqueRepository;
    private final SanteJourRepository santeJourRepository;
    private final SanteSommeilRepository santeSommeilRepository;
    private final SanteSyncStateRepository santeSyncStateRepository;
    private final NoctuaBriefingRepository noctuaBriefingRepository;
    private final CaloriesSeanceService caloriesSeanceService;

    // WHY: les séances saisies dans Chiron appartiennent à l'athlète et restent ; seules partent
    // les mesures que la montre y a ajoutées, et leurs calories redeviennent une estimation.
    @Override
    @Transactional
    public void effacer(Utilisateur utilisateur) {
        santeActiviteRepository.findByUtilisateurAndSource(utilisateur, SourceActivite.CHIRON_MUSCU)
                .forEach(this::retirerLesMesures);
        santeActiviteRepository.effacerCellesDeGoogle(utilisateur);
        santeFrequenceCardiaqueRepository.effacerTout(utilisateur);
        santeJourRepository.effacerTout(utilisateur);
        santeSommeilRepository.effacerTout(utilisateur);
        santeSyncStateRepository.effacerTout(utilisateur);
        noctuaBriefingRepository.effacerTout(utilisateur);
    }

    private void retirerLesMesures(SanteActivite activite) {
        activite.setFcMoyenne(null);
        activite.setFcMin(null);
        activite.setFcMax(null);
        activite.setMinutesZoneBasse(null);
        activite.setMinutesZoneBruleuse(null);
        activite.setMinutesZoneCardio(null);
        activite.setMinutesZonePic(null);
        activite.setMinutesZoneActive(null);
        activite.setChargeCardio(null);
        activite.setExternalId(null);
        activite.setStatutEnrichissement(StatutEnrichissement.ABANDONNE);
        activite.setProchaineTentativeAt(null);
        Integer estimees = caloriesSeanceService.estimer(activite);
        activite.setCalories(estimees);
        activite.setCaloriesEstimees(estimees != null);
        santeActiviteRepository.save(activite);
    }
}
