package com.kronos.chiron.seance.service.impl;

import com.kronos.chiron.seance.dto.MeilleureSerieDto;
import com.kronos.chiron.seance.dto.PassagePrecedentDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.service.PassagePrecedentService;
import com.kronos.chiron.seance.service.ProgressionExercice;
import com.kronos.chiron.seance.service.Soulevement;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Optional;
import java.util.function.ToDoubleFunction;
import java.util.stream.Collectors;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
@RequiredArgsConstructor
public class PassagePrecedentServiceImpl implements PassagePrecedentService {

    private static final Duration FORME_ACTUELLE = Duration.ofDays(90);

    private final ExerciceRepository exerciceRepository;
    private final SeanceMapper seanceMapper;
    private final Clock clock;

    @Override
    @Transactional(readOnly = true)
    public Optional<PassagePrecedentDto> dernierPassage(String username, Long definitionId) {
        List<Exercice> passages = exerciceRepository.findPassages(username, definitionId).stream()
                .filter(e -> !e.getSeries().isEmpty())
                .toList();
        if (passages.isEmpty()) return Optional.empty();
        if (!changeSelonLaSalle(passages.getFirst())) return Optional.of(resume(passages, null, null));
        List<PassagePrecedentDto> parSalle = passages.stream()
                .filter(e -> salle(e) != null)
                .collect(Collectors.groupingBy(PassagePrecedentServiceImpl::salle, LinkedHashMap::new,
                        Collectors.toList()))
                .values().stream().map(surPlace -> resume(surPlace, null, null)).toList();
        return Optional.of(resume(passages, parSalle, mieux(passages)));
    }

    private PassagePrecedentDto resume(List<Exercice> passages, List<PassagePrecedentDto> parSalle,
            MeilleureSerieDto mieux) {
        Exercice dernier = passages.getFirst();
        int reference = Soulevement.facteur(dernier);
        return new PassagePrecedentDto(
                dernier.getSeance().getStartTime(),
                seanceMapper.toExerciceDto(dernier),
                meilleur(passages, e -> Soulevement.meilleur(e, reference, Serie::getPoids)),
                meilleur(passages, e -> Soulevement.meilleur1Rm(e, reference)),
                repsSansCharge(passages), salle(dernier), parSalle, mieux);
    }

    // WHY: un record d'il y a deux ans ne dit rien de la charge à mettre aujourd'hui. On montre donc le sommet
    // des trois derniers mois, et le plus ancien seulement si l'exercice a été laissé de côté depuis.
    private MeilleureSerieDto mieux(List<Exercice> passages) {
        LocalDateTime seuil = LocalDateTime.now(clock).minus(FORME_ACTUELLE);
        List<Exercice> recents = passages.stream().filter(e -> e.getSeance().getStartTime().isAfter(seuil)).toList();
        return sommet(recents).or(() -> sommet(passages)).orElse(null);
    }

    private static Optional<MeilleureSerieDto> sommet(List<Exercice> passages) {
        return ProgressionExercice.record(passages).map(record -> new MeilleureSerieDto(record.serie().getPoids(),
                record.serie().getNombreReps(), record.exercice().getCharges(), record.exercice().isUnilateral(),
                record.exercice().getSeance().getStartTime(), salle(record.exercice())));
    }

    private static boolean changeSelonLaSalle(Exercice exercice) {
        return exercice.getDefinition() != null && exercice.getDefinition().getTypeEquipement() != null
                && exercice.getDefinition().getTypeEquipement().changeSelonLaSalle();
    }

    private static Long salle(Exercice exercice) {
        return exercice.getSeance().getSalleId();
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
