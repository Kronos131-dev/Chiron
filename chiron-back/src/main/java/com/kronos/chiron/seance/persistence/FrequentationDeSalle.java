package com.kronos.chiron.seance.persistence;

import java.time.LocalDateTime;

public interface FrequentationDeSalle {

    Long getSalleId();

    int getSeances();

    LocalDateTime getDerniereFois();
}
