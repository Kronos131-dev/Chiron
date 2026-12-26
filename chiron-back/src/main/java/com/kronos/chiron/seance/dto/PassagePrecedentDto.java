package com.kronos.chiron.seance.dto;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Objects;
import java.util.Optional;

public record PassagePrecedentDto(LocalDateTime quand, ExerciceDto exercice, double chargeMax, double meilleur1Rm,
        int repsSansCharge, Long salleId, List<PassagePrecedentDto> parSalle, MeilleureSerieDto mieux) {

    public PassagePrecedentDto(LocalDateTime quand, ExerciceDto exercice, double chargeMax, double meilleur1Rm,
            int repsSansCharge) {
        this(quand, exercice, chargeMax, meilleur1Rm, repsSansCharge, null, null, null);
    }

    public boolean changeSelonLaSalle() {
        return parSalle != null;
    }

    public Optional<PassagePrecedentDto> dans(Long salle) {
        return parSalle.stream().filter(passage -> Objects.equals(passage.salleId, salle)).findFirst();
    }
}
