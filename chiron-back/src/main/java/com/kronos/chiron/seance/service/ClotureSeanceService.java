package com.kronos.chiron.seance.service;

import com.kronos.chiron.seance.model.Seance;

public interface ClotureSeanceService {

    void cloturer(Seance seance);

    void abandonner(Seance seance);
}
