package com.kronos.chiron.core.ia.service;

import com.kronos.chiron.core.ia.model.AppelIa;

public interface MesureIa {

    void verifierQuota(Long utilisateurId);

    void noter(AppelIa appel);

    void purger();
}
