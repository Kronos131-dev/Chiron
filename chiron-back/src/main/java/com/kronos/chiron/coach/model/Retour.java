package com.kronos.chiron.coach.model;

import com.fasterxml.jackson.annotation.JsonSubTypes;
import com.fasterxml.jackson.annotation.JsonTypeInfo;
import com.kronos.chiron.journalier.dto.EtatDuJourDto;
import com.kronos.chiron.nutrition.dto.LigneRetireeDto;
import com.kronos.chiron.salle.dto.SalleExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;

import java.time.LocalDate;
import java.util.List;

// WHY: ce qui est écrit ici doit rester lisible après une mise à jour : une action enregistrée hier
// s'annule encore demain. Un champ peut s'ajouter, jamais changer de nom.
@JsonTypeInfo(use = JsonTypeInfo.Id.NAME, property = "type")
@JsonSubTypes({
        @JsonSubTypes.Type(value = Retour.SeanceDemarree.class, name = "SEANCE_DEMARREE"),
        @JsonSubTypes.Type(value = Retour.SeriesAjoutees.class, name = "SERIES_AJOUTEES"),
        @JsonSubTypes.Type(value = Retour.SerieCorrigee.class, name = "SERIE_CORRIGEE"),
        @JsonSubTypes.Type(value = Retour.RepasEnregistre.class, name = "REPAS_ENREGISTRE"),
        @JsonSubTypes.Type(value = Retour.RepasRetire.class, name = "REPAS_RETIRE"),
        @JsonSubTypes.Type(value = Retour.PeseeNotee.class, name = "PESEE_NOTEE"),
        @JsonSubTypes.Type(value = Retour.EtatNote.class, name = "ETAT_NOTE"),
        @JsonSubTypes.Type(value = Retour.NoteAjoutee.class, name = "NOTE_AJOUTEE"),
        @JsonSubTypes.Type(value = Retour.NoteOubliee.class, name = "NOTE_OUBLIEE"),
        @JsonSubTypes.Type(value = Retour.ProgrammeCree.class, name = "PROGRAMME_CREE"),
        @JsonSubTypes.Type(value = Retour.ProgrammeModifie.class, name = "PROGRAMME_MODIFIE"),
        @JsonSubTypes.Type(value = Retour.SalleEnregistree.class, name = "SALLE_ENREGISTREE"),
        @JsonSubTypes.Type(value = Retour.OrdreEnvoye.class, name = "ORDRE_ENVOYE")})
public sealed interface Retour {

    record SeanceDemarree(Long seanceId) implements Retour {
    }

    record SeriesAjoutees(Long seanceId, Long exerciceId, List<SerieNotee> series, boolean exerciceCree,
            boolean seanceCreee) implements Retour {
    }

    record SerieCorrigee(SerieNotee avant, SerieNotee apres) implements Retour {
    }

    record RepasEnregistre(LocalDate jour, List<Long> lignes) implements Retour {
    }

    record RepasRetire(LocalDate jour, List<LigneRetireeDto> lignes) implements Retour {
    }

    record PeseeNotee(LocalDate jour, Double avant, double apres) implements Retour {
    }

    record EtatNote(EtatDuJourDto avant, EtatDuJourDto apres) implements Retour {
    }

    record NoteAjoutee(Long noteId) implements Retour {
    }

    record NoteOubliee(MemoryNoteType nature, String contenu) implements Retour {
    }

    record ProgrammeCree(Long programmeId, SeanceDto apres) implements Retour {
    }

    record ProgrammeModifie(SeanceDto avant, SeanceDto apres) implements Retour {
    }

    record SalleEnregistree(Long salleId, boolean creee, List<SalleExerciceDto> avant,
            List<SalleExerciceDto> apres) implements Retour {
    }

    record OrdreEnvoye(Long ordreId) implements Retour {
    }

    record SerieNotee(Long id, double poids, int reps) {
    }
}
