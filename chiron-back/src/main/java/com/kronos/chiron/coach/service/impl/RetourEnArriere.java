package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.model.Retour.SerieNotee;
import com.kronos.chiron.coach.service.MemoryNoteService;
import com.kronos.chiron.journalier.dto.EtatDuJourDto;
import com.kronos.chiron.journalier.service.RecoveryService;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;

import java.util.List;
import java.util.Objects;

import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

@Component
@RequiredArgsConstructor
class RetourEnArriere {

    private final UtilisateurRepository utilisateurs;
    private final SeanceRepository seances;
    private final ProgrammeService programmes;
    private final SeanceMapper mapper;
    private final JournalAlimentaireService journal;
    private final PeseeService pesees;
    private final RecoveryService recuperation;
    private final MemoryNoteService notes;
    private final SalleService salles;
    private final SeanceTelephoneService telephone;

    void revenir(Long utilisateurId, Retour retour) {
        Utilisateur utilisateur = utilisateurs.findById(utilisateurId)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        String username = utilisateur.getUsername();
        switch (retour) {
            case Retour.SeanceDemarree r -> effacerSiVide(utilisateurId, r.seanceId());
            case Retour.SeriesAjoutees r -> retirerLesSeries(utilisateurId, r);
            case Retour.SerieCorrigee r -> remettreLaSerie(utilisateurId, r);
            case Retour.RepasEnregistre r -> journal.supprimer(username, r.jour(), r.lignes());
            case Retour.RepasRetire r -> journal.remettre(username, r.jour(), r.lignes());
            case Retour.PeseeNotee r -> remettreLaPesee(username, r);
            case Retour.EtatNote r -> remettreLEtat(utilisateur, r);
            case Retour.NoteAjoutee r -> notes.delete(utilisateur, r.noteId());
            case Retour.NoteOubliee r -> notes.save(utilisateur, r.nature(), r.contenu());
            case Retour.ProgrammeCree r -> {
                exigerInchange(username, r.programmeId(), r.apres());
                programmes.deleteProgramme(r.programmeId(), username);
            }
            case Retour.ProgrammeModifie r -> {
                exigerInchange(username, r.avant().id(), r.apres());
                programmes.sauvegarderProgramme(username, r.avant());
            }
            case Retour.SalleEnregistree r -> remettreLaSalle(username, r);
            case Retour.OrdreEnvoye r -> telephone.annuler(utilisateurId, r.ordreId());
        }
    }

    private void effacerSiVide(Long utilisateurId, Long seanceId) {
        Seance seance = seance(utilisateurId, seanceId);
        if (!seance.getExercices().isEmpty()) throw changeDepuis();
        seances.delete(seance);
    }

    private void retirerLesSeries(Long utilisateurId, Retour.SeriesAjoutees retour) {
        Seance seance = seance(utilisateurId, retour.seanceId());
        Exercice exercice = seance.getExercices().stream()
                .filter(e -> Objects.equals(e.getId(), retour.exerciceId())).findFirst()
                .orElseThrow(RetourEnArriere::changeDepuis);
        List<Serie> ajoutees = retour.series().stream().map(notee -> inchangee(exercice, notee)).toList();
        exercice.getSeries().removeAll(ajoutees);
        if (retour.exerciceCree() && exercice.getSeries().isEmpty()) seance.getExercices().remove(exercice);
        if (retour.seanceCreee() && seance.getExercices().isEmpty()) seances.delete(seance);
    }

    private void remettreLaSerie(Long utilisateurId, Retour.SerieCorrigee retour) {
        Serie serie = seances.findSerie(utilisateurId, retour.apres().id()).orElseThrow(RetourEnArriere::changeDepuis);
        if (!estRestee(serie, retour.apres())) throw changeDepuis();
        serie.setPoids(retour.avant().poids());
        serie.setNombreReps(retour.avant().reps());
    }

    private void remettreLaPesee(String username, Retour.PeseeNotee retour) {
        List<PeseeDto> actuelle = pesees.entre(username, retour.jour(), retour.jour());
        if (actuelle.isEmpty() || actuelle.getFirst().poidsKg() != retour.apres()) throw changeDepuis();
        if (retour.avant() == null) pesees.supprimer(username, retour.jour());
        else
            pesees.peser(username, new PeseeDto(retour.jour(), retour.avant()));
    }

    private void remettreLEtat(Utilisateur utilisateur, Retour.EtatNote retour) {
        EtatDuJourDto actuel = recuperation.lire(utilisateur, retour.apres().date());
        if (!actuel.equals(retour.apres())) throw changeDepuis();
        recuperation.remettre(utilisateur, retour.avant());
    }

    private void remettreLaSalle(String username, Retour.SalleEnregistree retour) {
        SalleDto actuelle = salles.lire(username).salles().stream()
                .filter(salle -> salle.id().equals(retour.salleId())).findFirst()
                .orElseThrow(RetourEnArriere::changeDepuis);
        boolean utilisee = retour.creee() && actuelle.seances() > 0;
        if (utilisee || !actuelle.exercices().equals(retour.apres())) throw changeDepuis();
        if (retour.creee()) salles.supprimer(username, retour.salleId());
        else
            salles.remettre(username, retour.salleId(), retour.avant());
    }

    private void exigerInchange(String username, Long programmeId, SeanceDto attendu) {
        Seance actuel;
        try {
            actuel = programmes.getProgrammeById(programmeId, username);
        } catch (ErrorResponseException e) {
            throw changeDepuis();
        }
        if (!contenu(mapper.toDto(actuel)).equals(contenu(attendu))) throw changeDepuis();
    }

    // WHY: chaque sauvegarde d'un programme recrée ses exercices, donc leurs identifiants. On compare ce
    // que l'athlète y lit, pas les numéros de ligne.
    private static List<ExerciceDto> contenu(SeanceDto programme) {
        return programme.exercices().stream()
                .map(e -> new ExerciceDto(null, e.nom(), e.commentaire(), e.exerciceDefinitionId(),
                        sansIdentite(e.series()), e.blockId(), e.blockType(), null, null, e.unilateral(),
                        e.reposSecondes(), e.charges()))
                .toList();
    }

    private static List<SerieDto> sansIdentite(List<SerieDto> series) {
        return series == null ? null : series.stream().map(SerieDto::sansIdentite).toList();
    }

    private Seance seance(Long utilisateurId, Long seanceId) {
        return seances.findById(seanceId)
                .filter(s -> s.getUtilisateur().getId().equals(utilisateurId))
                .orElseThrow(RetourEnArriere::changeDepuis);
    }

    private static Serie inchangee(Exercice exercice, SerieNotee notee) {
        return exercice.getSeries().stream()
                .filter(serie -> Objects.equals(serie.getId(), notee.id()) && estRestee(serie, notee))
                .findFirst()
                .orElseThrow(RetourEnArriere::changeDepuis);
    }

    private static boolean estRestee(Serie serie, SerieNotee notee) {
        return serie.getPoids() == notee.poids() && serie.getNombreReps() == notee.reps();
    }

    private static ErrorResponseException changeDepuis() {
        return conflict("Ces données ont changé depuis : corrige-les directement dans ton carnet");
    }
}
