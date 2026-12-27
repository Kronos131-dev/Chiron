package com.kronos.chiron.programme.service.impl;

import com.kronos.chiron.programme.dto.ApercuExerciceDto;
import com.kronos.chiron.programme.dto.PropositionSeanceDto;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.salle.service.SalleService;

import java.time.Clock;

import static com.kronos.chiron.core.exceptions.ErrorFactory.forbidden;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import com.kronos.chiron.course.persistence.CourseTraceRepository;
import com.kronos.chiron.fitbit.service.FitbitPushService;
import com.kronos.chiron.seance.service.CardioCalorieService;
import com.kronos.chiron.seance.service.DureeSeance;
import com.kronos.chiron.sante.service.ActiviteEnrichissementService;

import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.dto.DegressifDto;
import com.kronos.chiron.seance.model.CardioType;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.exercice.service.EffortMusculaire;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.model.Degressif;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.seance.persistence.SeanceFaite;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.Soulevement;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class ProgrammeServiceImpl implements ProgrammeService {

    private static final Logger logger = LoggerFactory.getLogger(ProgrammeService.class);

    private static final Limit HISTORIQUE_UTILE = Limit.of(60);

    private final SeanceRepository seanceRepository;
    private final UtilisateurRepository utilisateurRepository;
    private final ExerciceDefinitionRepository exerciceDefinitionRepository;
    private final CardioCalorieService cardioCalorieService;
    private final SalleService salles;
    private final ActiviteEnrichissementService activiteEnrichissementService;
    private final FitbitPushService fitbitPushService;
    private final CourseTraceRepository courseTraceRepository;

    private final Clock clock;
    @Transactional
    @Override
    public Seance sauvegarderProgramme(String username, SeanceDto seanceDto) {
        return sauvegarderProgramme(username, seanceDto, null);
    }

    @Transactional
    @Override
    public Seance sauvegarderProgramme(String username, SeanceDto seanceDto, String forUsername) {
        Utilisateur requestUser = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));

        Seance seance = null;
        boolean isUpdate = false;
        Utilisateur targetUser = requestUser;
        LocalDateTime previousEndTime = null;

        if (seanceDto.id() != null) {
            Seance existingSeance = seanceRepository.findById(seanceDto.id())
                    .orElseThrow(() -> notFound("Program not found"));

            Utilisateur owner = existingSeance.getUtilisateur();
            if (!owner.getUsername().equals(username)) {
                if (!owner.getCoaches().contains(requestUser) && requestUser.getRole() != Role.ADMIN) {
                    throw forbidden("Access denied. You are not authorized to modify this program.");
                }
            }

            targetUser = owner;
            previousEndTime = existingSeance.getEndTime();

            boolean requestedHistorique = seanceDto.historique() != null ? seanceDto.historique() : false;

            if (existingSeance.isHistorique() == requestedHistorique) {
                isUpdate = true;
                seance = existingSeance;
                seance.getExercices().clear();
            } else {
                isUpdate = false;
                seance = new Seance();
            }
        } else {
            seance = new Seance();
            if (forUsername != null && !forUsername.equals(username)) {
                Utilisateur athlete = utilisateurRepository.findByUsername(forUsername)
                        .orElseThrow(() -> notFound("Athlete not found: " + forUsername));
                if (!athlete.getCoaches().contains(requestUser) && requestUser.getRole() != Role.ADMIN) {
                    throw forbidden("Access denied. You are not a coach of " + forUsername + ".");
                }
                targetUser = athlete;
            }
        }

        Optional<Seance> dejaRecue = dejaRecue(seanceDto.cleEnvoi(), targetUser, isUpdate);
        if (dejaRecue.isPresent()) return dejaRecue.get();

        if (!isUpdate) {
            seance.setCleEnvoi(seanceDto.cleEnvoi());
            seance.setUtilisateur(targetUser);
            seance.setStartTime(seanceDto.startTime() != null ? seanceDto.startTime() : LocalDateTime.now(clock));
            seance.setEndTime(seanceDto.endTime());
        } else {
            seance.setEndTime(seanceDto.endTime());
        }

        seance.setTitre(seanceDto.titre());
        seance.setNote(seanceDto.note());

        if (seanceDto.weekNumber() != null) {
            seance.setWeekNumber(seanceDto.weekNumber());
        }

        if (seanceDto.historique() != null) {
            seance.setHistorique(seanceDto.historique());
        } else {
            seance.setHistorique(false);
        }

        if (!isUpdate && seance.isHistorique()) {
            Optional<Seance> origine = modeleAppartenant(seanceDto.modeleId(), targetUser);
            seance.setModeleId(origine.filter(modele -> !modele.isPreparee()).map(Seance::getId).orElse(null));
            origine.filter(Seance::isPreparee).ifPresent(seanceRepository::delete);
        }
        if (seance.isHistorique()) {
            salles.sienne(targetUser.getId(), seanceDto.salleId()).ifPresent(seance::setSalleId);
        }

        if (seanceDto.exercices() != null) {
            int position = 0;
            for (ExerciceDto exoDto : seanceDto.exercices()) {
                Exercice exercice = new Exercice();
                exercice.setNom(exoDto.nom());
                exercice.setCommentaire(exoDto.commentaire());
                exercice.setUnilateral(exoDto.unilateral());
                exercice.setDisplayOrder(position++);
                exercice.setBlockId(exoDto.blockId());
                exercice.setBlockType(exoDto.blockType());
                exercice.setReposSecondes(exoDto.reposSecondes());

                ExerciceDefinition definition = null;
                if (exoDto.exerciceDefinitionId() != null) {
                    definition = exerciceDefinitionRepository.findById(exoDto.exerciceDefinitionId()).orElse(null);
                    if (definition != null) exercice.setDefinition(definition);
                }
                exercice.setCharges(chargesNotees(exoDto, definition));
                CardioType cardioType = definition != null ? definition.getCardioType() : null;
                double poidsCorps = targetUser.getPoidsCorps() != null ? targetUser.getPoidsCorps() : 0.0;

                if (exoDto.series() != null) {
                    for (SerieDto serieDto : exoDto.series()) {
                        Serie serie = new Serie();
                        serie.setPoids(serieDto.poids() != null ? serieDto.poids() : 0.0);
                        serie.setNombreReps(serieDto.reps() != null ? serieDto.reps() : 0);
                        serie.setCommentaire(serieDto.commentaire());

                        serie.setDureeMin(serieDto.dureeMin());
                        serie.setDistanceM(serieDto.distanceM());
                        serie.setAllureKmh(serieDto.allureKmh());
                        serie.setPentePct(serieDto.pentePct());
                        serie.setCourseTraceId(traceAppartenant(serieDto.courseTraceId(), targetUser));
                        serie.setVideoCle(seance.isHistorique() ? serieDto.videoCle() : null);
                        if (cardioType != null) {
                            serie.setCalories(cardioCalorieService.estimate(
                                    cardioType, serieDto.dureeMin(), serieDto.allureKmh(),
                                    serieDto.pentePct(), serieDto.distanceM(), poidsCorps));
                        }

                        if (serieDto.degressifs() != null) {
                            for (DegressifDto degDto : serieDto.degressifs()) {
                                Degressif degressif = new Degressif();
                                degressif.setPoids(degDto.poids() != null ? degDto.poids() : 0.0);
                                degressif.setNombreReps(degDto.reps() != null ? degDto.reps() : 0);
                                serie.addDegressif(degressif);
                            }
                        }

                        exercice.addSerie(serie);
                    }
                }
                seance.addExercice(exercice);
            }
        }

        Seance saved = seanceRepository.save(seance);

        boolean isSessionJustClosed = previousEndTime == null && saved.getEndTime() != null;
        if (Boolean.TRUE.equals(seanceDto.historique())
                && ((!isUpdate && saved.getEndTime() != null) || isSessionJustClosed)) {
            activiteEnrichissementService.planifierEnrichissement(saved);
            if (DureeSeance.de(saved).isPresent()) pousserApresCommit(saved.getId());
        }

        if (seanceDto.exercices() != null) {
            Set<Long> usedDefinitionIds = seanceDto.exercices().stream()
                    .map(ExerciceDto::exerciceDefinitionId)
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
            if (!usedDefinitionIds.isEmpty()) {
                exerciceDefinitionRepository.incrementUsageCount(usedDefinitionIds);
                salles.completerAvec(saved);
            }
        }

        return saved;
    }

    private static int chargesNotees(ExerciceDto exercice, ExerciceDefinition definition) {
        return exercice.charges() != null
                ? Math.clamp(exercice.charges(), 0, 2)
                : Soulevement.chargesParDefaut(definition, exercice.unilateral());
    }

    // WHY: un téléphone qui perd le réseau juste après l'envoi ne sait pas si la séance est arrivée,
    // et la renvoie. La clé qu'il a tirée une fois pour toutes fait du second envoi un simple accusé
    // de réception, au lieu d'une séance en double dans le journal.
    private Optional<Seance> dejaRecue(String cleEnvoi, Utilisateur proprietaire, boolean miseAJour) {
        if (cleEnvoi == null || miseAJour) return Optional.empty();
        return seanceRepository.findByUtilisateurIdAndCleEnvoi(proprietaire.getId(), cleEnvoi);
    }

    // WHY: planifierEnrichissement écrit la ligne sante_activite dans la transaction de cette
    // méthode, qui n'est pas encore commitée. Le push est @Async : son thread ouvre sa propre
    // transaction, ne voit pas cette ligne, et le drapeau pousseGoogle qu'il doit y poser se
    // perd — la synchronisation ne reconnaît alors plus la séance comme étant la nôtre et
    // recalcule au lieu de recopier les mesures de Google. Attendre le commit ferme la course.
    // Hors transaction, l'agent vocal appelant le même service, le push part directement.
    private void pousserApresCommit(Long seanceId) {
        if (!TransactionSynchronizationManager.isSynchronizationActive()) {
            fitbitPushService.pousserSeance(seanceId);
            return;
        }
        TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
            @Override
            public void afterCommit() {
                fitbitPushService.pousserSeance(seanceId);
            }
        });
    }

    // WHY: le modèle d'origine arrive du client. Un identifiant qui ne désigne pas un modèle de
    // l'utilisateur est ignoré plutôt que refusé : la séance doit s'enregistrer, seul son
    // rattachement automatique à un export en pâtirait.
    private Optional<Seance> modeleAppartenant(Long modeleId, Utilisateur proprietaire) {
        if (modeleId == null) return Optional.empty();
        return seanceRepository.findById(modeleId)
                .filter(modele -> !modele.isHistorique())
                .filter(modele -> modele.getUtilisateur() != null
                        && Objects.equals(modele.getUtilisateur().getId(), proprietaire.getId()));
    }

    // WHY: la trace est téléversée avant la séance, donc son identifiant arrive du client.
    // Sans ce contrôle, un identifiant deviné rattacherait la sortie d'un autre athlète.
    private Long traceAppartenant(Long courseTraceId, Utilisateur proprietaire) {
        if (courseTraceId == null) return null;
        if (!courseTraceRepository.existsByIdAndUtilisateur(courseTraceId, proprietaire)) {
            throw forbidden("Cette trace de course appartient à un autre utilisateur");
        }
        return courseTraceId;
    }

    @Override
    public List<Seance> getProgrammes(String username) {
        List<Seance> programmes = seanceRepository.findProgrammes(username);
        logger.info("Found {} programmes for user {}", programmes.size(), username);
        return programmes;
    }

    @Transactional
    @Override
    public Seance preparerSeance(String username, SeanceDto seanceDto) {
        Seance seance = sauvegarderProgramme(username, seanceDto);
        seance.setPreparee(true);
        salles.sienne(seance.getUtilisateur().getId(), seanceDto.salleId()).ifPresent(seance::setSalleId);
        return seance;
    }

    @Override
    public List<Seance> getPreparees(String username) {
        return seanceRepository.findByUtilisateurUsernameAndPrepareeTrueOrderByStartTimeDesc(username);
    }

    @Transactional(readOnly = true)
    @Override
    public List<PropositionSeanceDto> getPropositionsPreparees(String username) {
        return getPreparees(username).stream().map(seance -> proposition(seance, null, null)).toList();
    }

    @Transactional(readOnly = true)
    @Override
    public List<PropositionSeanceDto> getPropositions(String username) {
        List<Seance> modeles = seanceRepository.findProgrammes(username);
        if (modeles.isEmpty()) return List.of();

        List<SeanceFaite> faites = seanceRepository.findFaites(username, HISTORIQUE_UTILE);
        List<Long> suite = new ArrayList<>();
        Map<Long, LocalDateTime> derniereFois = new HashMap<>();
        for (SeanceFaite faite : faites) {
            modeleDOrigine(faite, modeles).ifPresent(modeleId -> {
                suite.add(modeleId);
                derniereFois.putIfAbsent(modeleId, faite.getStartTime());
            });
        }

        Long suggeree = prochaineSeance(suite, modeles.stream().map(Seance::getId).toList());
        return modeles.stream()
                .map(modele -> proposition(modele, derniereFois.get(modele.getId()), suggeree))
                .toList();
    }

    private Optional<Long> modeleDOrigine(SeanceFaite faite, List<Seance> modeles) {
        Optional<Long> parLien = modeles.stream()
                .map(Seance::getId)
                .filter(id -> id.equals(faite.getModeleId()))
                .findFirst();
        if (parLien.isPresent() || faite.getTitre() == null) return parLien;
        return modeles.stream()
                .filter(modele -> modele.getTitre() != null
                        && modele.getTitre().strip().equalsIgnoreCase(faite.getTitre().strip()))
                .map(Seance::getId)
                .findFirst();
    }

    // WHY: proposer la séance la plus ancienne ramènerait sans fin les programmes abandonnés. Ce
    // que l'athlète a enchaîné la fois précédente décrit son cycle réel, quel que soit le découpage.
    private Long prochaineSeance(List<Long> suite, List<Long> modeles) {
        if (suite.isEmpty()) return modeles.getFirst();
        Long derniere = suite.getFirst();
        int fois = suite.subList(1, suite.size()).indexOf(derniere);
        if (fois >= 0) return suite.get(fois);
        return modeles.get((modeles.indexOf(derniere) + 1) % modeles.size());
    }

    private PropositionSeanceDto proposition(Seance modele, LocalDateTime derniereFois, Long suggeree) {
        return new PropositionSeanceDto(
                modele.getId(),
                modele.getTitre(),
                modele.getExercices().stream().mapToInt(exercice -> exercice.getSeries().size()).sum(),
                modele.getExercices().stream().map(this::apercu).toList(),
                EffortMusculaire.musclesSollicites(modele.getExercices()),
                derniereFois,
                modele.getId().equals(suggeree));
    }

    private ApercuExerciceDto apercu(Exercice exercice) {
        List<Serie> series = exercice.getSeries();
        ExerciceDefinition definition = exercice.getDefinition();
        return new ApercuExerciceDto(
                definition == null ? null : definition.getId(),
                exercice.getNom(),
                series.size(),
                series.stream().mapToInt(Serie::getNombreReps).min().orElse(0),
                series.stream().mapToInt(Serie::getNombreReps).max().orElse(0),
                series.stream().mapToDouble(Serie::getPoids).max().orElse(0),
                series.stream().map(Serie::getDureeMin).filter(Objects::nonNull).mapToDouble(Double::doubleValue)
                        .sum());
    }

    @Transactional
    @Override
    public void reorderProgrammes(String username, List<Long> orderedIds) {
        if (orderedIds == null || orderedIds.isEmpty()) return;

        Utilisateur requestUser = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));

        List<Seance> programmes = seanceRepository.findAllById(orderedIds);
        if (programmes.size() != orderedIds.size()) {
            throw notFound("One or more programmes not found.");
        }

        for (Seance s : programmes) {
            Utilisateur owner = s.getUtilisateur();
            if (!owner.getUsername().equals(username)
                    && !owner.getCoaches().contains(requestUser)
                    && requestUser.getRole() != Role.ADMIN) {
                throw forbidden("Access denied. You cannot reorder this programme.");
            }
        }

        java.util.Map<Long, Seance> byId = programmes.stream()
                .collect(Collectors.toMap(Seance::getId, s -> s));

        for (int i = 0; i < orderedIds.size(); i++) {
            byId.get(orderedIds.get(i)).setDisplayOrder(i);
        }
    }

    @Override
    public Seance getProgrammeById(Long id, String username) {
        Seance seance = seanceRepository.findById(id)
                .orElseThrow(() -> notFound("Program not found"));

        Utilisateur requestUser = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));
        Utilisateur owner = seance.getUtilisateur();

        if (!owner.getUsername().equals(username)) {
            boolean isCoach = owner.getCoaches().contains(requestUser);
            boolean isPublic = owner.getIsPublic() != null && owner.getIsPublic();
            boolean isAdmin = requestUser.getRole() == Role.ADMIN;

            if (!isCoach && !isPublic && !isAdmin) {
                throw forbidden("Access denied. This profile is private.");
            }
        }

        return seance;
    }

    @Transactional
    @Override
    public void deleteProgramme(Long id, String username) {
        Seance seance = seanceRepository.findById(id)
                .orElseThrow(() -> notFound("Program not found"));

        Utilisateur requestUser = utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("User not found"));
        Utilisateur owner = seance.getUtilisateur();

        if (!owner.getUsername().equals(username)) {
            if (!owner.getCoaches().contains(requestUser) && requestUser.getRole() != Role.ADMIN) {
                throw forbidden("Access denied. You cannot delete this program.");
            }
        }
        seanceRepository.delete(seance);
    }

    @Transactional
    @Override
    public Seance copyProgramme(Long programmeId, String targetUsername) {
        Utilisateur targetUser = utilisateurRepository.findByUsername(targetUsername)
                .orElseThrow(() -> notFound("Target user not found"));

        Seance sourceSeance = seanceRepository.findById(programmeId)
                .orElseThrow(() -> notFound("Source program not found"));

        if (!sourceSeance.getUtilisateur().getUsername().equals(targetUsername)) {
            boolean isPublic = sourceSeance.getUtilisateur().getIsPublic() != null
                    && sourceSeance.getUtilisateur().getIsPublic();
            boolean isAdmin = targetUser.getRole() == Role.ADMIN;

            if (!isPublic && !isAdmin) {
                throw forbidden("Cannot copy a program from a private profile.");
            }
        }

        Seance newSeance = new Seance();
        newSeance.setTitre(sourceSeance.getTitre() + " (Copie)");
        newSeance.setNote(sourceSeance.getNote());
        newSeance.setStartTime(LocalDateTime.now(clock));
        newSeance.setUtilisateur(targetUser);
        newSeance.setHistorique(false);
        newSeance.setWeekNumber(0);

        int copyPosition = 0;
        for (Exercice sourceExo : sourceSeance.getExercices()) {
            Exercice newExo = new Exercice();
            newExo.setNom(sourceExo.getNom());
            newExo.setCommentaire(sourceExo.getCommentaire());
            newExo.setUnilateral(sourceExo.isUnilateral());
            newExo.setCharges(sourceExo.getCharges());
            newExo.setDefinition(sourceExo.getDefinition());
            newExo.setDisplayOrder(copyPosition++);
            newExo.setBlockId(sourceExo.getBlockId());
            newExo.setBlockType(sourceExo.getBlockType());
            newExo.setReposSecondes(sourceExo.getReposSecondes());

            for (Serie sourceSerie : sourceExo.getSeries()) {
                Serie newSerie = new Serie();
                newSerie.setPoids(sourceSerie.getPoids());
                newSerie.setNombreReps(sourceSerie.getNombreReps());
                newSerie.setCommentaire(sourceSerie.getCommentaire());
                newSerie.setDureeMin(sourceSerie.getDureeMin());
                newSerie.setDistanceM(sourceSerie.getDistanceM());
                newSerie.setAllureKmh(sourceSerie.getAllureKmh());
                newSerie.setPentePct(sourceSerie.getPentePct());
                newSerie.setCalories(sourceSerie.getCalories());

                for (Degressif sourceDegressif : sourceSerie.getDegressifs()) {
                    Degressif newDegressif = new Degressif();
                    newDegressif.setPoids(sourceDegressif.getPoids());
                    newDegressif.setNombreReps(sourceDegressif.getNombreReps());
                    newSerie.addDegressif(newDegressif);
                }

                newExo.addSerie(newSerie);
            }
            newSeance.addExercice(newExo);
        }

        return seanceRepository.save(newSeance);
    }
}
