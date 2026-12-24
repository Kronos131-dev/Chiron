package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.ActionCoach;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.persistence.ActionCoachRepository;
import com.kronos.chiron.coach.service.ActionCoachService;
import com.kronos.chiron.coach.tools.Resultat;
import com.kronos.chiron.coach.tools.Tour;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.json.JsonMapper;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.List;
import java.util.Map;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static java.util.stream.Collectors.groupingBy;
import static java.util.stream.Collectors.mapping;
import static java.util.stream.Collectors.toList;

@Service
@RequiredArgsConstructor
@Slf4j
public class ActionCoachServiceImpl implements ActionCoachService {

    private static final Duration FENETRE_DE_REPRISE = Duration.ofSeconds(60);
    private static final int CONSERVATION_JOURS = 90;
    private static final int TITRE_MAX = 200;

    private final ActionCoachRepository actions;
    private final RetourEnArriere retours;
    private final JsonMapper json;
    private final Clock clock;

    @Transactional
    @Override
    public ActionDto noter(Tour tour, String outil, String empreinte, Resultat resultat) {
        String titre = resultat.carte().titre();
        return ActionDto.de(actions.save(ActionCoach.builder()
                .utilisateurId(tour.utilisateurId())
                .conversationId(tour.conversationId())
                .origine(tour.origine())
                .tour(tour.cle())
                .outil(outil)
                .empreinte(empreinte)
                .titre(titre.length() > TITRE_MAX ? titre.substring(0, TITRE_MAX) : titre)
                .lignes(String.join("\n", resultat.carte().lignes()))
                .retour(resultat.retour() == null
                        ? null
                        : json.writerFor(Retour.class).writeValueAsString(resultat.retour()))
                .creeLe(LocalDateTime.now(clock))
                .build()));
    }

    // WHY: dans l'application, deux demandes identiques au sein d'une même réponse sont toujours une
    // hésitation du modèle. Un assistant extérieur n'a pas de tour à nous donner, mais il rejoue un
    // appel dont la réponse s'est perdue : dans la minute, le même appel est une reprise.
    @Transactional(readOnly = true)
    @Override
    public Optional<ActionDto> dejaFaite(Tour tour, String empreinte) {
        Optional<ActionCoach> jumelle = tour.origine() == Origine.COACH
                ? actions.findFirstByUtilisateurIdAndTourAndEmpreinteAndAnnuleeLeIsNull(tour.utilisateurId(),
                        tour.cle(), empreinte)
                : actions.findFirstByUtilisateurIdAndEmpreinteAndCreeLeAfterAndAnnuleeLeIsNullOrderByCreeLeDesc(
                        tour.utilisateurId(), empreinte, LocalDateTime.now(clock).minus(FENETRE_DE_REPRISE));
        return jumelle.map(ActionDto::de);
    }

    @Transactional(readOnly = true)
    @Override
    public Map<String, List<ActionDto>> parTour(Long utilisateurId, Collection<String> tours) {
        if (tours.isEmpty()) return Map.of();
        return actions.findByUtilisateurIdAndTourInOrderByIdAsc(utilisateurId, tours).stream()
                .collect(groupingBy(ActionCoach::getTour, mapping(ActionDto::de, toList())));
    }

    @Transactional
    @Override
    public ActionDto annuler(Long utilisateurId, Long actionId) {
        ActionCoach action = actions.findByIdAndUtilisateurId(actionId, utilisateurId)
                .orElseThrow(() -> notFound("Action introuvable"));
        if (action.getAnnuleeLe() != null) return ActionDto.de(action);
        if (action.getRetour() == null) throw conflict("Cette action ne s'annule pas");
        retours.revenir(utilisateurId, json.readValue(action.getRetour(), Retour.class));
        action.setAnnuleeLe(LocalDateTime.now(clock));
        return ActionDto.de(actions.save(action));
    }

    @Transactional
    @Scheduled(cron = "0 45 3 * * *")
    @Override
    public void purger() {
        int retirees = actions.purger(LocalDateTime.now(clock).minusDays(CONSERVATION_JOURS));
        if (retirees > 0) log.info("ACTIONS_COACH_PURGEES {}", retirees);
    }
}
