package com.kronos.chiron.coach.tools;

import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.service.SalleService;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static java.util.stream.Collectors.joining;

final class Salles {

    private Salles() {
    }

    static SalleDto exiger(SalleService salles, String username, String nom) {
        return salles.nommee(username, nom).orElseThrow(() -> {
            String connues = salles.lire(username).salles().stream().map(SalleDto::nom).collect(joining(", "));
            return notFound("Aucune salle « " + nom.strip() + " ». "
                    + (connues.isEmpty() ? "Aucune n'est enregistrée." : "Salles connues : " + connues + "."));
        });
    }
}
