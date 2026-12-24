package com.kronos.chiron.push.service;

import com.kronos.chiron.push.model.PushSubscription;

import java.util.List;

public interface WebPushService {

    void envoyer(List<PushSubscription> abonnements, String titre, String corps, String url);
}
