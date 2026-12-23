package com.kronos.chiron.exercice.persistence;

public record NomExercice(Long id, String nom, String nomEn) {

    public String pourLeModele() {
        return nom.equals(nomEn) ? nom : nom + " | " + nomEn;
    }
}
