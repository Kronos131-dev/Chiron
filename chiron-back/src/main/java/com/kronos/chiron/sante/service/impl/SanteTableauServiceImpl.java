package com.kronos.chiron.sante.service.impl;

import com.kronos.chiron.sante.dto.SanteCarteDto;
import com.kronos.chiron.sante.dto.SantePreparationJourDto;
import com.kronos.chiron.sante.model.SanteCarte;
import com.kronos.chiron.sante.persistence.SanteCarteRepository;
import com.kronos.chiron.sante.service.PreparationService;
import com.kronos.chiron.sante.service.SanteTableauService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.util.List;
import java.util.regex.Pattern;
import java.util.stream.IntStream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;

@Service
@RequiredArgsConstructor
@Transactional(readOnly = true)
public class SanteTableauServiceImpl implements SanteTableauService {

    private static final int CARTES_MAX = 60;
    private static final int JOURS_MAX = 90;
    private static final Pattern CLE_VALIDE = Pattern.compile("[a-zA-Z0-9]{1,40}");

    private final SanteCarteRepository santeCarteRepository;
    private final PreparationService preparationService;
    private final Clock clock;

    @Override
    public List<SanteCarteDto> getDisposition(Utilisateur utilisateur) {
        return santeCarteRepository.findByUtilisateurOrderByRangAsc(utilisateur).stream()
                .map(carte -> new SanteCarteDto(carte.getCle(), carte.isLarge(), carte.isVisible()))
                .toList();
    }

    @Override
    @Transactional
    public List<SanteCarteDto> enregistrerDisposition(Utilisateur utilisateur, List<SanteCarteDto> cartes) {
        verifier(cartes);
        santeCarteRepository.effacerTout(utilisateur);
        santeCarteRepository.saveAll(IntStream.range(0, cartes.size())
                .mapToObj(rang -> versCarte(utilisateur, cartes.get(rang), rang))
                .toList());
        return cartes;
    }

    @Override
    public List<SantePreparationJourDto> getPreparations(Utilisateur utilisateur, int jours) {
        int n = Math.max(1, Math.min(jours, JOURS_MAX));
        LocalDate premier = LocalDate.now(clock).minusDays(n - 1L);
        return IntStream.range(0, n)
                .mapToObj(premier::plusDays)
                .map(date -> new SantePreparationJourDto(date, preparationService.calculer(utilisateur, date)))
                .filter(jour -> jour.score() != null)
                .toList();
    }

    private SanteCarte versCarte(Utilisateur utilisateur, SanteCarteDto carte, int rang) {
        return SanteCarte.builder()
                .utilisateur(utilisateur)
                .cle(carte.cle())
                .rang(rang)
                .large(carte.large())
                .visible(carte.visible())
                .build();
    }

    private void verifier(List<SanteCarteDto> cartes) {
        boolean clesValides = cartes.stream()
                .allMatch(carte -> carte != null && carte.cle() != null && CLE_VALIDE.matcher(carte.cle()).matches());
        if (cartes.size() > CARTES_MAX || !clesValides) {
            throw badRequest("Cette disposition n'est pas valable");
        }
        if (cartes.stream().map(SanteCarteDto::cle).distinct().count() != cartes.size()) {
            throw badRequest("Une carte ne peut apparaître qu'une fois");
        }
    }
}
