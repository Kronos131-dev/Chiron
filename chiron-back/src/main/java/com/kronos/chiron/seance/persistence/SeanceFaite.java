package com.kronos.chiron.seance.persistence;

import java.time.LocalDateTime;

public interface SeanceFaite {

    Long getModeleId();

    String getTitre();

    LocalDateTime getStartTime();
}
