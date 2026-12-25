package com.kronos.chiron.push.service;

import com.kronos.chiron.push.dto.PushSubscriptionRequestDto;
import com.kronos.chiron.push.model.PushSubscription;
import com.kronos.chiron.utilisateur.model.Utilisateur;

import java.util.List;

public interface PushSubscriptionService {

    void enregistrer(Utilisateur utilisateur, PushSubscriptionRequestDto request);

    void desabonner(Utilisateur utilisateur, String endpoint);

    List<String> adresses(Utilisateur utilisateur);

    List<PushSubscription> pourLeBilanHebdo();

    List<PushSubscription> desAdministrateurs();
}
