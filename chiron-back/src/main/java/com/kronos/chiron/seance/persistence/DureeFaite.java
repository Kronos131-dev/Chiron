package com.kronos.chiron.seance.persistence;

import java.time.LocalDateTime;

public interface DureeFaite {

    LocalDateTime getDebut();

    LocalDateTime getFin();

    long getExercicesDeMusculation();
}
