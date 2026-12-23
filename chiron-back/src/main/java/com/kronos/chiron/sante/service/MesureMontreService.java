package com.kronos.chiron.sante.service;

import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Optional;

public interface MesureMontreService {

    Optional<Integer> caloriesEntre(String token, LocalDateTime debut, LocalDateTime fin);

    void mesurerSeances(Utilisateur utilisateur, String token, LocalDate from, LocalDate to);
}
