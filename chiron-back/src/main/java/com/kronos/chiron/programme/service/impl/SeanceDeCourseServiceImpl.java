package com.kronos.chiron.programme.service.impl;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.programme.service.SeanceDeCourseService;
import com.kronos.chiron.seance.model.CardioType;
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
public class SeanceDeCourseServiceImpl implements SeanceDeCourseService {

    private static final String TITRE = "Course à pied";
    private static final String FICHE = "cardio_outdoor_running";

    private final SeanceRepository seances;
    private final ExerciceDefinitionRepository definitions;
    private final Clock clock;

    @Transactional
    @Override
    public void offrir(Utilisateur coureur) {
        List<Seance> programmes = seances.findProgrammes(coureur.getUsername());
        if (programmes.stream().anyMatch(SeanceDeCourseServiceImpl::faitCourirDehors)) return;
        definitions.findByExternalId(FICHE).ifPresent(fiche -> {
            programmes.forEach(programme -> programme.setDisplayOrder(programme.getDisplayOrder() + 1));
            seances.save(sortie(fiche, coureur));
        });
    }

    private Seance sortie(ExerciceDefinition fiche, Utilisateur coureur) {
        Exercice course = Exercice.builder().nom(fiche.nomAffiche()).definition(fiche)
                .unilateral(fiche.isUnilateral()).charges(fiche.getCharges()).displayOrder(0).build();
        course.addSerie(new Serie());
        Seance seance = Seance.builder().titre(TITRE).startTime(LocalDateTime.now(clock)).utilisateur(coureur)
                .displayOrder(0).build();
        seance.addExercice(course);
        return seance;
    }

    private static boolean faitCourirDehors(Seance programme) {
        return programme.getExercices().stream().map(Exercice::getDefinition)
                .anyMatch(fiche -> fiche != null && fiche.getCardioType() == CardioType.COURSE_EXTERIEUR);
    }
}
