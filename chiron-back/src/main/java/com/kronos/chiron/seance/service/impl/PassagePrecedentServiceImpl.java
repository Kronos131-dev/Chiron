package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import com.kronos.chiron.seance.service.Soulevement;
import java.util.List;
import java.util.Optional;
import java.util.function.ToDoubleFunction;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PassagePrecedentServiceImpl implements PassagePrecedentService {

    private final ExerciceRepository exerciceRepository;
    private final SeanceMapper seanceMapper;

    @Override
    @Transactional(readOnly = true)
    public Optional<PassagePrecedentDto> dernierPassage(String username, Long definitionId) {
        List<Exercice> passages = exerciceRepository.findPassages(username, definitionId);
        return passages.stream()
                .filter(e -> !e.getSeries().isEmpty())
                .findFirst()
                .map(dernier -> resume(dernier, passages));
    }

    private PassagePrecedentDto resume(Exercice dernier, List<Exercice> passages) {
        int reference = Soulevement.facteur(dernier);
        return new PassagePrecedentDto(
                dernier.getSeance().getStartTime(),
                seanceMapper.toExerciceDto(dernier),
                meilleur(passages, e -> Soulevement.meilleur(e, reference, Serie::getPoids)),
                meilleur(passages, e -> Soulevement.meilleur1Rm(e, reference)),
                repsSansCharge(passages));
    }

    private static double meilleur(List<Exercice> passages, ToDoubleFunction<Exercice> mesure) {
        return passages.stream().mapToDouble(mesure).max().orElse(0);
    }

    private static int repsSansCharge(List<Exercice> passages) {
        return passages.stream()
                .flatMap(e -> e.getSeries().stream())
                .filter(serie -> serie.getPoids() == 0)
                .mapToInt(Serie::getNombreReps)
                .max().orElse(0);
    }
}
