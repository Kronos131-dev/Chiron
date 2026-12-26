package com.kronos.chiron.exercice.model;

public enum TypeEquipement {
    POIDS_DU_CORPS, HALTERES, BARRE, MACHINE, POULIE, KETTLEBELL, ELASTIQUE, BARRE_FIXE, ANNEAUX, SANGLES, DISQUE, MEDECINE_BALL, SWISS_BALL, ROULEAU, CARDIO, WOD, AUTRE;

    // WHY: 60 kg à la poulie ou sur une presse ne pèsent pas pareil d'une salle à l'autre : nombre de poulies,
    // levier, frottement. Vingt kilos sur une barre sont partout vingt kilos.
    public boolean changeSelonLaSalle() {
        return this == MACHINE || this == POULIE;
    }
}
