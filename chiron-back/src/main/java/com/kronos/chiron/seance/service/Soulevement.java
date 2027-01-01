package com.kronos.chiron.seance.service;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;
import java.util.EnumSet;
import java.util.Set;
import java.util.function.ToDoubleFunction;

public final class Soulevement {

    // WHY: Brzycki reste juste jusqu'à 5 répétitions, mais sa courbe convexe s'emballe au-delà
    // (33 % à 10 reps, 44 % à 12). Passer sur un amortissement logarithmique plafonné à 12 garde
    // un 1RM crédible sur les séries moyennes et longues sans casser la monotonie.
    private static final int REPS_BRZYCKI = 5;
    private static final int REPS_SIGNIFICATIVES = 12;
    private static final double MULTIPLICATEUR_A_CINQ = 36.0 / (37 - REPS_BRZYCKI);
    private static final double PENTE_LOG = 0.12;

    private static final Set<MuscleGroup> BAS_DU_CORPS = EnumSet.of(MuscleGroup.QUADRICEPS,
            MuscleGroup.ISCHIO_JAMBIERS, MuscleGroup.FESSIERS, MuscleGroup.MOLLETS, MuscleGroup.ADDUCTEURS,
            MuscleGroup.ABDUCTEURS);
    private static final Set<TypeEquipement> TENU_EN_MAIN = EnumSet.of(TypeEquipement.HALTERES,
            TypeEquipement.KETTLEBELL);

    private Soulevement() {
    }

    public static double multiplicateur1Rm(int reps) {
        if (reps <= 0) return 0;
        int effectives = Math.min(reps, REPS_SIGNIFICATIVES);
        if (effectives <= REPS_BRZYCKI) {
            return 36.0 / (37 - effectives);
        }
        return MULTIPLICATEUR_A_CINQ + PENTE_LOG * Math.log((double) effectives / REPS_BRZYCKI);
    }

    public static double unRepMax(double poids, int reps) {
        if (poids <= 0 || reps <= 0) return 0;
        return poids * multiplicateur1Rm(reps);
    }

    public static double tonnage(Exercice exercice) {
        double parCote = exercice.getSeries().stream()
                .mapToDouble(serie -> serie.getPoids() * serie.getNombreReps() + serie.getDegressifs().stream()
                        .mapToDouble(degressif -> degressif.getPoids() * degressif.getNombreReps())
                        .sum())
                .sum();
        return parCote * facteur(exercice);
    }

    // WHY: une machine ou une poulie ne pèse pas pareil d'une salle à l'autre. Sa charge ne se compare donc
    // que sur place, alors qu'une barre de 80 kg en pèse 80 partout.
    public static boolean changeSelonLaSalle(Exercice exercice) {
        ExerciceDefinition definition = exercice.getDefinition();
        return definition != null && definition.getTypeEquipement() != null
                && definition.getTypeEquipement().changeSelonLaSalle();
    }

    public static int facteur(Exercice exercice) {
        return facteur(exercice.getCharges(), exercice.isUnilateral());
    }

    public static int facteur(int charges, boolean unilateral) {
        return charges * (unilateral ? 2 : 1);
    }

    // WHY: d'une séance à l'autre, le même développé peut avoir été noté « 30 par haltère », « 60 au
    // total » ou « 30 d'un seul bras ». Ramener chaque poids à la façon de noter de référence compare ce
    // que porte réellement chaque côté du corps, et évite de voir un record dans un changement d'écriture.
    private static double ramene(double poids, int facteur, int reference) {
        return facteur == 0 || reference == 0 ? poids : poids * facteur / reference;
    }

    public static double meilleur(Exercice exercice, int reference, ToDoubleFunction<Serie> mesure) {
        return exercice.getSeries().stream()
                .mapToDouble(serie -> ramene(mesure.applyAsDouble(serie), facteur(exercice), reference))
                .max().orElse(0);
    }

    public static double meilleur1Rm(Exercice exercice, int reference) {
        if (exercice.getCharges() == 0) return 0;
        return meilleur(exercice, reference, serie -> unRepMax(serie.getPoids(), serie.getNombreReps()));
    }

    // WHY: passer un curl à un bras laisse une seule haltère en main ; passer un squat haltères sur une
    // jambe n'en retire aucune.
    public static int chargesParDefaut(ExerciceDefinition definition, boolean unilateral) {
        if (definition == null) return 1;
        boolean chargesInchangees = !unilateral || definition.isUnilateral()
                || (TENU_EN_MAIN.contains(definition.getTypeEquipement())
                        && BAS_DU_CORPS.contains(definition.getMusclePrincipal()));
        return chargesInchangees ? definition.getCharges() : Math.min(1, definition.getCharges());
    }

    public static String convention(Exercice exercice) {
        ExerciceDefinition definition = exercice.getDefinition();
        return convention(exercice.getCharges(), exercice.isUnilateral(),
                definition == null ? null : definition.getTypeEquipement());
    }

    public static String convention(int charges, boolean unilateral, TypeEquipement materiel) {
        String poids = switch (charges) {
            case 0 -> "poids d'assistance";
            case 2 -> "poids " + parCharge(materiel);
            default -> "";
        };
        String reps = unilateral ? "reps de chaque côté" : "";
        return poids.isEmpty() || reps.isEmpty() ? poids + reps : poids + ", " + reps;
    }

    private static String parCharge(TypeEquipement materiel) {
        if (materiel == null) return "par haltère ou par côté";
        return switch (materiel) {
            case HALTERES -> "par haltère";
            case KETTLEBELL -> "par kettlebell";
            case POULIE -> "par poulie";
            default -> "par côté";
        };
    }
}
