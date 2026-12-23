package com.kronos.chiron.nutrition.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.exceptions.ErrorFactory.unprocessableEntity;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.nutrition.model.ButNutrition;
import com.kronos.chiron.nutrition.model.NiveauActivite;
import com.kronos.chiron.nutrition.model.ObjectifNutrition;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionDto;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionRequest;
import com.kronos.chiron.nutrition.persistence.ObjectifNutritionRepository;
import com.kronos.chiron.nutrition.service.CalculObjectif;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.function.Function;

@Service
@RequiredArgsConstructor
public class ObjectifNutritionServiceImpl implements ObjectifNutritionService {

    private final ObjectifNutritionRepository repository;
    private final UtilisateurRepository utilisateurRepository;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public ObjectifNutritionDto lire(String username) {
        Utilisateur u = utilisateur(username);
        LocalDate jour = LocalDate.now(clock);
        return repository.findFirstByUtilisateurIdAndDepuisLessThanEqualOrderByDepuisDesc(u.getId(), jour)
                .map(o -> dto(u, o.getActivite(), o.getBut(), o.isAutomatique(), macros(o)))
                .orElseGet(() -> {
                    NiveauActivite activite = CalculObjectif.activitePour(u.getFrequenceVisee());
                    ButNutrition but = CalculObjectif.butPour(u.getObjectifPrincipal());
                    return dto(u, activite, but, true, CalculObjectif.calculer(u, activite, but, jour));
                });
    }

    @Transactional
    @Override
    public ObjectifNutritionDto definir(String username, ObjectifNutritionRequest demande) {
        Utilisateur u = utilisateur(username);
        MacrosDto cible = demande.automatique()
                ? CalculObjectif.calculer(u, demande.activite(), demande.but(), LocalDate.now(clock))
                : saisie(demande);
        if (cible == null) {
            throw unprocessableEntity("Il manque au profil : " + String.join(", ", CalculObjectif.manquants(u)));
        }
        enregistrer(u, demande.activite(), demande.but(), demande.automatique(), cible);
        return dto(u, demande.activite(), demande.but(), demande.automatique(), cible);
    }

    @Transactional
    @Override
    public void recalculer(Utilisateur u) {
        LocalDate jour = LocalDate.now(clock);
        repository.findFirstByUtilisateurIdAndDepuisLessThanEqualOrderByDepuisDesc(u.getId(), jour)
                .filter(ObjectifNutrition::isAutomatique)
                .ifPresent(o -> {
                    MacrosDto cible = CalculObjectif.calculer(u, o.getActivite(), o.getBut(), jour);
                    if (cible != null) enregistrer(u, o.getActivite(), o.getBut(), true, cible);
                });
    }

    @Transactional(readOnly = true)
    @Override
    public Function<LocalDate, MacrosDto> cibles(Utilisateur u) {
        List<ObjectifNutrition> objectifs = repository.findByUtilisateurIdOrderByDepuisAsc(u.getId());
        if (objectifs.isEmpty()) {
            MacrosDto parDefaut = CalculObjectif.calculer(u, CalculObjectif.activitePour(u.getFrequenceVisee()),
                    CalculObjectif.butPour(u.getObjectifPrincipal()), LocalDate.now(clock));
            return jour -> parDefaut;
        }
        return jour -> macros(objectifs.stream()
                .filter(o -> !o.getDepuis().isAfter(jour))
                .reduce((avant, apres) -> apres)
                .orElse(objectifs.getFirst()));
    }

    private void enregistrer(Utilisateur u, NiveauActivite activite, ButNutrition but, boolean automatique,
            MacrosDto cible) {
        LocalDate jour = LocalDate.now(clock);
        ObjectifNutrition objectif = repository.findByUtilisateurIdAndDepuis(u.getId(), jour)
                .orElseGet(() -> ObjectifNutrition.builder().utilisateur(u).depuis(jour).build());
        objectif.setActivite(activite);
        objectif.setBut(but);
        objectif.setAutomatique(automatique);
        objectif.setKcal(cible.kcal());
        objectif.setProteines(cible.proteines());
        objectif.setGlucides(cible.glucides());
        objectif.setLipides(cible.lipides());
        repository.save(objectif);
    }

    private MacrosDto saisie(ObjectifNutritionRequest d) {
        if (d.kcal() == null || d.proteines() == null || d.glucides() == null || d.lipides() == null) {
            throw badRequest("Un objectif manuel demande les calories, les protéines, les glucides et les lipides");
        }
        return new MacrosDto(d.kcal(), d.proteines(), d.glucides(), d.lipides(), CalculObjectif.FIBRES_PAR_JOUR_G);
    }

    private ObjectifNutritionDto dto(Utilisateur u, NiveauActivite activite, ButNutrition but, boolean automatique,
            MacrosDto cible) {
        MacrosDto conseil = CalculObjectif.calculer(u, activite, but, LocalDate.now(clock));
        return new ObjectifNutritionDto(activite, but, automatique, cible, conseil, CalculObjectif.manquants(u));
    }

    private MacrosDto macros(ObjectifNutrition o) {
        return new MacrosDto(o.getKcal(), o.getProteines(), o.getGlucides(), o.getLipides(),
                CalculObjectif.FIBRES_PAR_JOUR_G);
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }
}
