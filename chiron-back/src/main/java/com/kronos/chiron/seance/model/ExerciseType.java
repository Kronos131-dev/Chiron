package com.kronos.chiron.seance.model;

import com.kronos.chiron.utilisateur.model.Sexe;
import lombok.Getter;

@Getter
public enum ExerciseType {

    // WHY: les seuils des exercices de force sont exprimés en points DOTS sur le mouvement
    // (1RM × coeffDOTS), calibrés autour d'un athlète de 80 kg (homme) et 60 kg (femme).
    DEVELOPPE_COUCHE("Développé Couché", false, null,
            new double[]{38.6, 46.9, 55.2, 63.4, 71.7, 80.0, 88.3},
            new double[]{26.6, 33.3, 39.9, 46.6, 54.5, 63.2, 73.2}),

    SQUAT("Squat", false, null,
            new double[]{52.4, 63.4, 71.7, 82.7, 93.8, 104.8, 115.8},
            new double[]{43.2, 53.2, 63.2, 73.2, 83.1, 96.4, 109.7}),

    SOULEVE_DE_TERRE("Soulevé de Terre", false, null,
            new double[]{60.7, 71.7, 82.7, 96.5, 110.3, 121.4, 132.4},
            new double[]{53.2, 66.5, 76.5, 89.8, 103.1, 116.4, 129.7}),

    TRACTIONS("Tractions", true, null,
            new double[]{57.9, 63.4, 69.0, 77.2, 85.5, 91.0, 96.5},
            new double[]{66.5, 70.5, 74.5, 79.8, 85.1, 91.8, 98.4}),

    DIPS("Dips", true, null,
            new double[]{60.7, 66.2, 74.5, 82.7, 91.0, 99.3, 107.6},
            new double[]{66.5, 71.2, 76.5, 82.5, 89.1, 96.4, 105.1}),

    // WHY: les paliers d'une course se mesurent en km/h, et non en secondes, pour que l'échelle
    // reste croissante comme celle des barres — un athlète plus fort a un ratio plus grand, un
    // coureur plus rapide a une vitesse plus grande, et le même parcours de seuils sert les deux.
    // 8 km/h sur 5 km, c'est 37 min 30 s ; 18 km/h, c'est 16 min 40 s. L'écart entre les deux
    // distances suit la formule de Riegel (t2 = t1 × (d2/d1)^1,06), qui coûte environ 4 % de
    // vitesse au doublement de la distance : 50 min sur 10 km valent le même palier que 24 min
    // sur 5 km.
    // WHY: le barème femme applique l'écart physiologique usuel (~10 %) en course de fond.
    COURSE_5KM("5 km", false, 5.0,
            new double[]{8.0, 9.5, 11.0, 12.5, 14.0, 16.0, 18.0},
            new double[]{7.2, 8.5, 9.8, 11.2, 12.6, 14.4, 16.2}),

    COURSE_10KM("10 km", false, 10.0,
            new double[]{7.5, 9.0, 10.5, 12.0, 13.5, 15.5, 17.5},
            new double[]{6.8, 8.0, 9.3, 10.7, 12.1, 13.9, 15.7});

    private final String nom;
    private final boolean bodyweightExercise;
    private final Double distanceKm;
    private final double[] seuilsHomme;
    private final double[] seuilsFemme;

    ExerciseType(String nom, boolean bodyweightExercise, Double distanceKm, double[] seuilsHomme,
            double[] seuilsFemme) {
        this.nom = nom;
        this.bodyweightExercise = bodyweightExercise;
        this.distanceKm = distanceKm;
        this.seuilsHomme = seuilsHomme;
        this.seuilsFemme = seuilsFemme;
    }

    public double[] seuilsPour(Sexe sexe) {
        if (sexe == Sexe.FEMME) return seuilsFemme.clone();
        if (sexe == Sexe.AUTRE) {
            double[] moyenne = new double[seuilsHomme.length];
            for (int i = 0; i < seuilsHomme.length; i++) {
                moyenne[i] = Math.round(((seuilsHomme[i] + seuilsFemme[i]) / 2.0) * 10.0) / 10.0;
            }
            return moyenne;
        }
        return seuilsHomme.clone();
    }

    public double[] getThresholds() {
        return seuilsHomme.clone();
    }

    public boolean isCourse() {
        return distanceKm != null;
    }

    public double vitesseKmh(int tempsSecondes) {
        return distanceKm / (tempsSecondes / 3600.0);
    }

    public int tempsSecondesPour(double vitesseKmh) {
        return (int) Math.round(distanceKm / vitesseKmh * 3600.0);
    }
}
