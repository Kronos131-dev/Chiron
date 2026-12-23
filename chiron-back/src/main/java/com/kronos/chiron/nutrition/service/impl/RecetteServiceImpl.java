package com.kronos.chiron.nutrition.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Recette;
import com.kronos.chiron.nutrition.model.RecetteIngredient;
import com.kronos.chiron.nutrition.dto.LigneRequest;
import com.kronos.chiron.nutrition.dto.RecetteDto;
import com.kronos.chiron.nutrition.dto.RecetteRequest;
import com.kronos.chiron.nutrition.persistence.RecetteRepository;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.RecetteService;
import java.util.List;
import java.util.Map;

@Service
@RequiredArgsConstructor
public class RecetteServiceImpl implements RecetteService {

    private final RecetteRepository repository;
    private final UtilisateurRepository utilisateurRepository;
    private final AlimentService aliments;

    @Transactional(readOnly = true)
    @Override
    public List<RecetteDto> lister(String username) {
        return repository.deLUtilisateur(utilisateur(username).getId()).stream().map(RecetteDto::de).toList();
    }

    @Transactional
    @Override
    public RecetteDto creer(String username, RecetteRequest demande) {
        return remplir(Recette.builder().utilisateur(utilisateur(username)).build(), demande);
    }

    @Transactional
    @Override
    public RecetteDto modifier(String username, Long id, RecetteRequest demande) {
        return remplir(trouver(username, id), demande);
    }

    @Transactional
    @Override
    public void supprimer(String username, Long id) {
        repository.delete(trouver(username, id));
    }

    private RecetteDto remplir(Recette recette, RecetteRequest demande) {
        List<LigneRequest> lignes = demande.ingredients();
        Map<Long, Aliment> parId = aliments.charger(recette.getUtilisateur().getId(),
                lignes.stream().map(LigneRequest::alimentId).distinct().toList());
        recette.setNom(demande.nom().trim());
        recette.setPortions(demande.portions());
        recette.getIngredients().clear();
        for (int i = 0; i < lignes.size(); i++) {
            LigneRequest ligne = lignes.get(i);
            recette.getIngredients().add(RecetteIngredient.builder().recette(recette).position(i)
                    .aliment(parId.get(ligne.alimentId())).quantiteG(ligne.quantiteG())
                    .unite(ligne.uniteOuGrammes()).quantite(ligne.quantiteSaisie()).build());
        }
        return RecetteDto.de(repository.save(recette));
    }

    private Recette trouver(String username, Long id) {
        return repository.findByIdAndUtilisateurId(id, utilisateur(username).getId())
                .orElseThrow(() -> notFound("recette", id));
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }
}
