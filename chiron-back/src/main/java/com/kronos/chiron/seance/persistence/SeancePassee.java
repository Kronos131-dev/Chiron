package com.kronos.chiron.seance.persistence;

import java.time.LocalDateTime;

public interface SeancePassee {

    LocalDateTime getDebut();

    LocalDateTime getFin();

    boolean getDuCardio();
}
