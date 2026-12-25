package com.kronos.chiron.nutrition.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Recette;
import com.kronos.chiron.nutrition.model.RepasPrevu;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.RecetteDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuRequest;
import com.kronos.chiron.nutrition.persistence.RecetteRepository;
import com.kronos.chiron.nutrition.persistence.RepasPrevuRepository;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.SemaineTypeService;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SemaineTypeServiceImpl implements SemaineTypeService {

    private final RepasPrevuRepository repository;
    private final RecetteRepository recettes;
    private final UtilisateurRepository utilisateurRepository;
    private final AlimentService aliments;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public List<RepasPrevuDto> lister(String username) {
        return repository.deLUtilisateur(utilisateur(username).getId()).stream().map(this::dto).toList();
    }

    @Transactional(readOnly = true)
    @Override
    public List<RepasPrevuDto> duJour(Long utilisateurId, DayOfWeek jour) {
        return repository.deLUtilisateur(utilisateurId).stream()
                .filter(p -> p.getJourSemaine() == jour).map(this::dto).toList();
    }

    @Transactional
    @Override
    public RepasPrevuDto ajouter(String username, RepasPrevuRequest d) {
        if ((d.alimentId() == null) == (d.recetteId() == null)) {
            throw badRequest("Un repas prévu porte soit un aliment, soit une recette");
        }
        Utilisateur u = utilisateur(username);
        if (!repository.existsByUtilisateurId(u.getId())) compterDesAujourdhui(u);
        RepasPrevu prevu = RepasPrevu.builder().utilisateur(u).jourSemaine(d.jourSemaine()).moment(d.moment())
                .quantite(d.quantite()).build();
        if (d.recetteId() != null) {
            prevu.setRecette(recettes.findByIdAndUtilisateurId(d.recetteId(), u.getId())
                    .orElseThrow(() -> notFound("recette", d.recetteId())));
            prevu.setUnite(UniteMenagere.PORTION);
        } else {
            if (d.quantiteG() == null) throw badRequest("La quantité en grammes est obligatoire pour un aliment");
            prevu.setAliment(aliments.charger(u.getId(), List.of(d.alimentId())).get(d.alimentId()));
            prevu.setQuantiteG(d.quantiteG());
            prevu.setUnite(d.unite() == null ? UniteMenagere.G : d.unite());
        }
        return dto(repository.save(prevu));
    }

    @Transactional
    @Override
    public void supprimer(String username, Long id) {
        repository.delete(repository.findByIdAndUtilisateurId(id, utilisateur(username).getId())
                .orElseThrow(() -> notFound("repas prévu", id)));
    }

    // WHY: un planning ne dit rien des jours où il n'existait pas. Le premier repas prévu fixe donc le point de
    // départ de la reprise, sinon la veille serait remplie avec des repas jamais mangés.
    private void compterDesAujourdhui(Utilisateur u) {
        u.setPlanningReprisLe(LocalDate.now(clock).minusDays(1));
    }

    private RepasPrevuDto dto(RepasPrevu p) {
        Aliment aliment = p.getAliment();
        Recette recette = p.getRecette();
        MacrosDto macros = aliment != null
                ? MacrosDto.de(aliment, p.getQuantiteG())
                : RecetteDto.parPortion(recette).fois(p.getQuantite());
        return new RepasPrevuDto(p.getId(), p.getJourSemaine(), p.getMoment(),
                aliment != null ? aliment.getNom() : recette.getNom(),
                aliment != null ? AlimentDto.de(aliment) : null, recette != null ? recette.getId() : null,
                p.getQuantiteG(), p.getUnite(), p.getQuantite(), macros.arrondis());
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }
}
