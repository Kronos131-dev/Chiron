package com.kronos.chiron.journalier.service.impl;

import com.kronos.chiron.journalier.service.RecoveryService;

import java.time.Clock;

import com.kronos.chiron.journalier.dto.EtatDuJourDto;
import com.kronos.chiron.journalier.model.EtatJournalier;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.journalier.persistence.EtatJournalierRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

@Service
@RequiredArgsConstructor
public class RecoveryServiceImpl implements RecoveryService {

    private final EtatJournalierRepository repository;

    private final Clock clock;
    @Transactional
    @Override
    public EtatJournalier upsert(Utilisateur user, LocalDate date,
            Double sommeilHeures,
            Integer fatigue, Integer courbatures,
            Integer stress, Integer energie,
            String notes) {
        EtatJournalier etat = repository.findByUtilisateurAndDate(user, date)
                .orElseGet(() -> EtatJournalier.builder()
                        .utilisateur(user)
                        .date(date)
                        .build());

        if (sommeilHeures != null) etat.setSommeilHeures(sommeilHeures);
        if (fatigue != null) etat.setFatigue(clamp(fatigue));
        if (courbatures != null) etat.setCourbatures(clamp(courbatures));
        if (stress != null) etat.setStress(clamp(stress));
        if (energie != null) etat.setEnergie(clamp(energie));
        if (notes != null && !notes.isBlank()) etat.setNotes(notes.trim());

        return repository.save(etat);
    }

    @Transactional(readOnly = true)
    @Override
    public EtatDuJourDto lire(Utilisateur user, LocalDate date) {
        return repository.findByUtilisateurAndDate(user, date).map(EtatDuJourDto::de)
                .orElseGet(() -> EtatDuJourDto.vide(date));
    }

    @Transactional(readOnly = true)
    @Override
    public List<EtatDuJourDto> entre(Utilisateur user, LocalDate debut, LocalDate fin) {
        return repository.findByUtilisateurAndDateBetweenOrderByDateAsc(user, debut, fin).stream()
                .map(EtatDuJourDto::de).toList();
    }

    @Transactional
    @Override
    public void remettre(Utilisateur user, EtatDuJourDto voulu) {
        repository.findByUtilisateurAndDate(user, voulu.date()).ifPresent(etat -> {
            if (voulu.estVide()) {
                repository.delete(etat);
                return;
            }
            etat.setSommeilHeures(voulu.sommeilHeures());
            etat.setFatigue(voulu.fatigue());
            etat.setCourbatures(voulu.courbatures());
            etat.setStress(voulu.stress());
            etat.setEnergie(voulu.energie());
            etat.setNotes(voulu.notes());
            repository.save(etat);
        });
    }

    @Transactional
    @Override
    public boolean upsertFromFitbit(Utilisateur user, LocalDate date, Double sommeilHeures) {
        if (sommeilHeures == null || sommeilHeures <= 0) {
            return false;
        }
        EtatJournalier etat = repository.findByUtilisateurAndDate(user, date)
                .orElseGet(() -> EtatJournalier.builder()
                        .utilisateur(user)
                        .date(date)
                        .build());

        if (etat.getSommeilHeures() != null) {
            return false;
        }
        etat.setSommeilHeures(sommeilHeures);
        repository.save(etat);
        return true;
    }

    @Transactional(readOnly = true)
    @Override
    public List<EtatJournalier> getRecent(Utilisateur user, int nbJours) {
        int days = Math.max(1, Math.min(nbJours, 90));
        LocalDate from = LocalDate.now(clock).minusDays(days - 1L);
        return repository.findByUtilisateurAndDateGreaterThanEqualOrderByDateDesc(user, from);
    }

    private Integer clamp(int v) {
        if (v < 1) return 1;
        if (v > 5) return 5;
        return v;
    }
}
