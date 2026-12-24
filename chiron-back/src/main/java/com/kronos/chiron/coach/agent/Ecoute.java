package com.kronos.chiron.coach.agent;

import com.kronos.chiron.coach.dto.ActionDto;

public interface Ecoute {

    Ecoute MUETTE = new Ecoute() {
    };

    default void conversation(Long id) {
    }

    default void outil(String nom) {
    }

    default void texte(String morceau) {
    }

    default void action(ActionDto action) {
    }
}
