package com.kronos.chiron.nutrition.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.nutrition.model.Pesee;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.persistence.PeseeRepository;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import com.kronos.chiron.nutrition.service.PeseeService;
import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class PeseeServiceImpl implements PeseeService {

    private final PeseeRepository repository;
    private final UtilisateurRepository utilisateurRepository;
    private final ObjectifNutritionService objectifs;

    @Transactional(readOnly = true)
    @Override
    public List<PeseeDto> entre(String username, LocalDate debut, LocalDate fin) {
        return repository.findByUtilisateurIdAndJourBetweenOrderByJour(utilisateur(username).getId(), debut, fin)
                .stream().map(p -> new PeseeDto(p.getJour(), p.getPoidsKg())).toList();
    }

    @Transactional
    @Override
    public PeseeDto peser(String username, PeseeDto demande) {
        Utilisateur u = utilisateur(username);
        Pesee pesee = repository.findByUtilisateurIdAndJour(u.getId(), demande.jour())
                .orElseGet(() -> Pesee.builder().utilisateur(u).jour(demande.jour()).build());
        pesee.setPoidsKg(demande.poidsKg());
        repository.saveAndFlush(pesee);
        suivreLaDerniere(u);
        return demande;
    }

    @Transactional
    @Override
    public void supprimer(String username, LocalDate jour) {
        Utilisateur u = utilisateur(username);
        repository.findByUtilisateurIdAndJour(u.getId(), jour).ifPresent(repository::delete);
        repository.flush();
        suivreLaDerniere(u);
    }

    private void suivreLaDerniere(Utilisateur u) {
        repository.findFirstByUtilisateurIdOrderByJourDesc(u.getId()).ifPresent(derniere -> {
            u.setPoidsCorps(derniere.getPoidsKg());
            utilisateurRepository.save(u);
            objectifs.recalculer(u);
        });
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }
}
