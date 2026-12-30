package com.kronos.chiron.programme.service.impl;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.programme.service.SeanceDEssaiService;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.List;

@Service
@RequiredArgsConstructor
public class SeanceDEssaiServiceImpl implements SeanceDEssaiService {

    private static final String TITRE = "Full body test";

    // WHY: la migration V95 a donné la même séance aux comptes qui existaient déjà. Changer celle-ci ne
    // change que les comptes à venir.
    private static final List<Prescription> CONTENU = List.of(
            new Prescription("Leg_Press", 3, 10),
            new Prescription("Dumbbell_Bench_Press", 3, 10),
            new Prescription("Wide-Grip_Lat_Pulldown", 3, 10),
            new Prescription("Seated_Leg_Curl", 3, 12),
            new Prescription("Side_Lateral_Raise", 3, 12),
            new Prescription("Crunches", 3, 15));

    private final SeanceRepository seances;
    private final ExerciceDefinitionRepository definitions;
    private final Clock clock;

    @Transactional
    @Override
    public void offrir(Utilisateur nouveau) {
        Seance seance = Seance.builder().titre(TITRE).startTime(LocalDateTime.now(clock)).utilisateur(nouveau).build();
        for (Prescription prescription : CONTENU) {
            definitions.findByExternalId(prescription.fiche())
                    .ifPresent(
                            fiche -> seance.addExercice(exercice(fiche, prescription, seance.getExercices().size())));
        }
        if (!seance.getExercices().isEmpty()) seances.save(seance);
    }

    private static Exercice exercice(ExerciceDefinition fiche, Prescription prescription, int rang) {
        Exercice exercice = Exercice.builder().nom(fiche.nomAffiche()).definition(fiche)
                .unilateral(fiche.isUnilateral()).charges(fiche.getCharges()).displayOrder(rang).build();
        for (int serie = 0; serie < prescription.series(); serie++) {
            exercice.addSerie(Serie.builder().nombreReps(prescription.reps()).build());
        }
        return exercice;
    }

    private record Prescription(String fiche, int series, int reps) {
    }
}
