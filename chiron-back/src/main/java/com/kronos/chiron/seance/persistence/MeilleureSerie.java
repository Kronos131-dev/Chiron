package com.kronos.chiron.seance.persistence;

public interface MeilleureSerie {

    Long getDefinitionId();

    int getCharges();

    boolean isUnilateral();

    int getReps();

    double getPoids();
}
