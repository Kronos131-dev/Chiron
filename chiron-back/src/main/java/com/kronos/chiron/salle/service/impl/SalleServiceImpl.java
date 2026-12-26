package com.kronos.chiron.salle.service.impl;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.salle.dto.MesSallesDto;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.salle.model.Salle;
import com.kronos.chiron.salle.persistence.SalleRepository;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.FrequentationDeSalle;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDateTime;
import java.util.Collection;
import java.util.Collections;
import java.util.Comparator;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.function.Function;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;
import static java.util.stream.Collectors.toMap;
import static java.util.stream.Collectors.toSet;

@Service
@RequiredArgsConstructor
public class SalleServiceImpl implements SalleService {

    private static final int NOM_MAX = 80;
    private static final int REPERE_MAX = 120;
    private static final int SALLES_MAX = 30;
    private static final Limit SEANCES_QUI_FONT_L_HABITUDE = Limit.of(3);

    private final SalleRepository salles;
    private final SeanceRepository seances;
    private final UtilisateurRepository utilisateurs;
    private final ExerciceDefinitionRepository definitions;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public MesSallesDto lire(String username) {
        Long utilisateurId = utilisateur(username).getId();
        return new MesSallesDto(lire(utilisateurId), seances.compterSansSalle(utilisateurId),
                habituelle(utilisateurId));
    }

    @Transactional
    @Override
    public SalleDto creer(String username, String nom) {
        Utilisateur utilisateur = utilisateur(username);
        List<Salle> siennes = salles.findByUtilisateurIdOrderByCreeLeDesc(utilisateur.getId());
        if (siennes.size() >= SALLES_MAX) throw badRequest("Trente salles au plus.");
        Salle salle = salles.saveAndFlush(Salle.builder().utilisateur(utilisateur)
                .nom(nomLibre(siennes, null, nom)).creeLe(LocalDateTime.now(clock)).build());
        return dto(salle, null);
    }

    @Transactional
    @Override
    public SalleDto renommer(String username, Long salleId, String nom) {
        Salle salle = salle(username, salleId);
        salle.setNom(nomLibre(salles.findByUtilisateurIdOrderByCreeLeDesc(salle.getUtilisateur().getId()), salleId,
                nom));
        return dto(salle);
    }

    @Transactional
    @Override
    public void supprimer(String username, Long salleId) {
        salles.delete(salle(username, salleId));
    }

    @Transactional
    @Override
    public SalleDto ranger(String username, Long salleId, List<SalleExerciceDto> exercices) {
        Salle salle = salle(username, salleId);
        Set<Long> demandes = exercices.stream().map(SalleExerciceDto::definitionId).collect(toSet());
        if (definitions.findAllById(demandes).size() < demandes.size()) throw notFound("Exercice introuvable.");
        exercices.forEach(exercice -> salle.ranger(exercice.definitionId(), repere(exercice.repere())));
        return dto(salle);
    }

    @Transactional
    @Override
    public SalleDto retirer(String username, Long salleId, Long definitionId) {
        Salle salle = salle(username, salleId);
        salle.retirer(definitionId);
        return dto(salle);
    }

    @Transactional
    @Override
    public SalleDto remettre(String username, Long salleId, List<SalleExerciceDto> exercices) {
        Salle salle = salle(username, salleId);
        Set<Long> gardes = exercices.stream().map(SalleExerciceDto::definitionId).collect(toSet());
        salle.getExercices().removeIf(range -> !gardes.contains(range.getDefinitionId()));
        exercices.forEach(exercice -> salle.ranger(exercice.definitionId(), exercice.repere()));
        return dto(salle);
    }

    @Transactional
    @Override
    public SalleDto rattacherLesAnciennesSeances(String username, Long salleId) {
        Salle salle = salle(username, salleId);
        seances.rattacherSansSalle(salle.getUtilisateur().getId(), salleId);
        completer(salleId, seances.findDefinitionsFaitesDans(salleId));
        return dto(salles.findById(salleId).orElseThrow(() -> notFound("Salle introuvable.")));
    }

    @Transactional
    @Override
    public void situer(String username, Long seanceId, Long salleId) {
        Seance seance = seances.findByIdAndUtilisateurIdAndHistoriqueTrue(seanceId, utilisateur(username).getId())
                .orElseThrow(() -> notFound("Séance introuvable."));
        seance.setSalleId(salleId == null ? null : salle(username, salleId).getId());
        completerAvec(seance);
    }

    @Transactional(readOnly = true)
    @Override
    public Optional<SalleDto> nommee(String username, String nom) {
        String cherche = normaliser(nom);
        return lire(utilisateur(username).getId()).stream()
                .filter(salle -> normaliser(salle.nom()).equals(cherche)).findFirst();
    }

    @Transactional(readOnly = true)
    @Override
    public Map<Long, String> noms(Long utilisateurId) {
        return salles.findByUtilisateurIdOrderByCreeLeDesc(utilisateurId).stream()
                .collect(toMap(Salle::getId, Salle::getNom));
    }

    // WHY: l'identifiant arrive du téléphone, parfois des heures après la séance. Une salle effacée entre-temps,
    // ou celle d'un autre athlète, est ignorée plutôt que refusée : la séance doit s'enregistrer.
    @Transactional(readOnly = true)
    @Override
    public Optional<Long> sienne(Long utilisateurId, Long salleId) {
        return Optional.ofNullable(salleId).filter(id -> salles.existsByIdAndUtilisateurId(id, utilisateurId));
    }

    @Transactional
    @Override
    public void completerAvec(Seance seance) {
        if (seance.getSalleId() == null || !seance.isHistorique()) return;
        completer(seance.getSalleId(), seance.getExercices().stream().map(Exercice::getDefinition)
                .filter(Objects::nonNull).map(ExerciceDefinition::getId).collect(toSet()));
    }

    private void completer(Long salleId, Collection<Long> definitionIds) {
        salles.findById(salleId).ifPresent(salle -> definitions.findAllById(definitionIds).stream()
                .filter(SalleServiceImpl::demandeUneSalle)
                .map(ExerciceDefinition::getId)
                .filter(id -> salle.exercice(id).isEmpty())
                .forEach(id -> salle.ranger(id, null)));
    }

    private static boolean demandeUneSalle(ExerciceDefinition definition) {
        return definition.getTypeEquipement() != TypeEquipement.POIDS_DU_CORPS
                && definition.getTypeEquipement() != TypeEquipement.WOD
                && definition.getCardioType() != CardioType.COURSE_EXTERIEUR;
    }

    private List<SalleDto> lire(Long utilisateurId) {
        Map<Long, FrequentationDeSalle> frequentations = frequentations(utilisateurId);
        return salles.findByUtilisateurIdOrderByCreeLeDesc(utilisateurId).stream()
                .map(salle -> dto(salle, frequentations.get(salle.getId())))
                .sorted(Comparator.comparing(SalleDto::derniereFois, Comparator.nullsLast(Comparator.reverseOrder())))
                .toList();
    }

    // WHY: une seule séance ailleurs, en voyage par exemple, ne change pas l'habitude ; une deuxième
    // la change. La dernière salle seule ferait enregistrer le retour dans la mauvaise.
    private Long habituelle(Long utilisateurId) {
        List<Long> recentes = seances.findSallesRecentes(utilisateurId, SEANCES_QUI_FONT_L_HABITUDE);
        return recentes.stream().filter(salle -> Collections.frequency(recentes, salle) > 1).findFirst()
                .or(() -> recentes.stream().findFirst()).orElse(null);
    }

    private Map<Long, FrequentationDeSalle> frequentations(Long utilisateurId) {
        return seances.findFrequentations(utilisateurId).stream()
                .collect(toMap(FrequentationDeSalle::getSalleId, Function.identity()));
    }

    private SalleDto dto(Salle salle) {
        salles.flush();
        return dto(salle, frequentations(salle.getUtilisateur().getId()).get(salle.getId()));
    }

    private static SalleDto dto(Salle salle, FrequentationDeSalle frequentation) {
        return new SalleDto(salle.getId(), salle.getNom(),
                salle.getExercices().stream()
                        .map(range -> new SalleExerciceDto(range.getDefinitionId(), range.getRepere())).toList(),
                frequentation == null ? 0 : frequentation.getSeances(),
                frequentation == null ? null : frequentation.getDerniereFois());
    }

    private static String nomLibre(List<Salle> siennes, Long saufId, String nom) {
        String propre = nom == null ? "" : nom.strip();
        if (propre.isEmpty() || propre.length() > NOM_MAX) {
            throw badRequest("Donne à la salle un nom de " + NOM_MAX + " caractères au plus.");
        }
        boolean pris = siennes.stream().filter(salle -> !salle.getId().equals(saufId))
                .anyMatch(salle -> normaliser(salle.getNom()).equals(normaliser(propre)));
        if (pris) throw conflict("Tu as déjà une salle « " + propre + " ».");
        return propre;
    }

    private static String repere(String repere) {
        if (repere == null || repere.isBlank()) return null;
        if (repere.strip().length() > REPERE_MAX) {
            throw badRequest("Un repère tient en " + REPERE_MAX + " caractères.");
        }
        return repere.strip();
    }

    private Salle salle(String username, Long salleId) {
        return salles.findByIdAndUtilisateurId(salleId, utilisateur(username).getId())
                .orElseThrow(() -> notFound("Salle introuvable."));
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurs.findByUsername(username).orElseThrow(() -> notFound("Utilisateur introuvable"));
    }
}
