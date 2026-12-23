package com.kronos.chiron.sante.service.impl;

import com.kronos.chiron.fitbit.client.FitbitClient;
import com.kronos.chiron.fitbit.client.GoogleHealthDataType;
import com.kronos.chiron.fitbit.client.GoogleHealthParser;
import com.kronos.chiron.sante.model.SanteActivite;
import com.kronos.chiron.sante.model.SanteFrequenceCardiaque;
import com.kronos.chiron.sante.model.SourceActivite;
import com.kronos.chiron.sante.model.StatutEnrichissement;
import com.kronos.chiron.sante.persistence.SanteActiviteRepository;
import com.kronos.chiron.sante.persistence.SanteFrequenceCardiaqueRepository;
import com.kronos.chiron.sante.service.ActiviteFusionService;
import com.kronos.chiron.sante.service.MesureMontreService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import tools.jackson.databind.JsonNode;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
@Slf4j
public class MesureMontreServiceImpl implements MesureMontreService {

    private static final Duration SEANCE_MAX = Duration.ofHours(5);
    private static final int MINUTES_PAR_BUCKET = 5;
    private static final int RETARD_TOLERE_MINUTES = 10;
    private static final double COUVERTURE_MIN = 0.6;

    private final FitbitClient fitbitClient;
    private final SanteActiviteRepository santeActiviteRepository;
    private final SanteFrequenceCardiaqueRepository santeFrequenceCardiaqueRepository;
    private final ActiviteFusionService activiteFusionService;
    private final Clock clock;

    // WHY: une seule fenêtre, large comme l'intervalle entier. Google additionne alors lui-même
    // les calories relevées minute par minute, repos compris : c'est le chiffre que montre
    // l'application Fitbit sur le même créneau.
    @Override
    public Optional<Integer> caloriesEntre(String token, LocalDateTime debut, LocalDateTime fin) {
        int secondes = (int) Duration.between(debut, fin).toSeconds();
        if (secondes <= 0) return Optional.empty();
        try {
            JsonNode reponse = fitbitClient.rollUp(token, GoogleHealthDataType.TOTAL_CALORIES,
                    debut.atZone(clock.getZone()).toInstant(), fin.atZone(clock.getZone()).toInstant(), secondes);
            return GoogleHealthParser.totalCalories(reponse);
        } catch (RuntimeException e) {
            log.warn("SANTE_CALORIES_FENETRE_ECHEC debut={} fin={} : {}", debut, fin, e.getMessage());
            return Optional.empty();
        }
    }

    @Override
    @Transactional
    public void mesurerSeances(Utilisateur utilisateur, String token, LocalDate from, LocalDate to) {
        santeActiviteRepository.findByUtilisateurAndSourceAndStartTimeBetweenOrderByStartTimeAsc(utilisateur,
                SourceActivite.CHIRON_MUSCU, from.atStartOfDay(), to.plusDays(1).atStartOfDay()).stream()
                .filter(this::montrePorteeJusquaLaFin)
                .forEach(seance -> mesurer(seance, token));
    }

    private void mesurer(SanteActivite seance, String token) {
        if (cardiaqueARecalculer(seance)) activiteFusionService.fusionnerActivite(seance);
        caloriesEntre(token, seance.getStartTime(), seance.getEndTime()).ifPresent(calories -> {
            seance.setCalories(calories);
            seance.setCaloriesEstimees(false);
            santeActiviteRepository.save(seance);
            log.info("SANTE_SEANCE_MESUREE activiteId={}", seance.getId());
        });
    }

    // WHY: une séance poussée vers Google a déjà reçu sa fréquence moyenne et ses zones, mesurées
    // par le capteur. Les recalculer par tranches de cinq minutes les ferait changer à chaque relevé.
    private boolean cardiaqueARecalculer(SanteActivite seance) {
        return !seance.isPousseGoogle() || seance.getFcMoyenne() == null
                || seance.getStatutEnrichissement() != StatutEnrichissement.COMPLET;
    }

    // WHY: Google comble les minutes sans mesure avec le métabolisme de base. Tant que la montre n'a
    // pas transmis toute la séance, le total serait donc plausible et beaucoup trop bas. Le pouls,
    // lui, n'est jamais comblé : il dit jusqu'où la montre a réellement transmis.
    private boolean montrePorteeJusquaLaFin(SanteActivite seance) {
        if (seance.getEndTime() == null) return false;
        Duration duree = Duration.between(seance.getStartTime(), seance.getEndTime());
        if (!duree.isPositive() || duree.compareTo(SEANCE_MAX) > 0) return false;
        List<SanteFrequenceCardiaque> pouls = santeFrequenceCardiaqueRepository
                .findByUtilisateurAndHorodatageBetweenOrderByHorodatageAsc(seance.getUtilisateur(),
                        seance.getStartTime(), seance.getEndTime());
        if (pouls.isEmpty()) return false;
        LocalDateTime dernierReleve = pouls.getLast().getHorodatage().plusMinutes(MINUTES_PAR_BUCKET);
        return !dernierReleve.isBefore(seance.getEndTime().minusMinutes(RETARD_TOLERE_MINUTES))
                && pouls.size() * MINUTES_PAR_BUCKET >= COUVERTURE_MIN * duree.toMinutes();
    }
}
