package com.kronos.chiron.coach.service.impl;

import com.kronos.chiron.coach.model.ChironMemoryNote;
import com.kronos.chiron.coach.service.ContexteAthleteService;
import com.kronos.chiron.coach.service.MemoryNoteService;
import com.kronos.chiron.coach.tools.Ecrits;
import com.kronos.chiron.coach.tools.PortraitAthlete;
import com.kronos.chiron.journalier.service.ConseilDeForme;
import com.kronos.chiron.journalier.service.RecoveryService;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.seance.dto.ExerciceTelephoneDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;
import com.kronos.chiron.seance.dto.SerieTelephoneDto;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import com.kronos.chiron.utilisateur.model.Role;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.Optional;

import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static java.util.stream.Collectors.joining;

@Service
@RequiredArgsConstructor
public class ContexteAthleteServiceImpl implements ContexteAthleteService {

    private static final DateTimeFormatter MAINTENANT = DateTimeFormatter
            .ofPattern("EEEE d MMMM yyyy (yyyy-MM-dd), HH:mm", Locale.FRANCE);
    private static final int NOTES = 10;
    private static final int NOTE_LONGUEUR_MAX = 300;
    private static final int JOURS_DE_FORME = 3;
    private static final int SEANCES_RECENTES_JOURS = 14;
    private static final int SEANCES_RECENTES = 3;

    private final UtilisateurRepository utilisateurs;
    private final MemoryNoteService notes;
    private final SeanceRepository seances;
    private final SeanceTelephoneService telephone;
    private final RecoveryService recuperation;
    private final JournalAlimentaireService journal;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public String decrire(Long utilisateurId) {
        Utilisateur athlete = utilisateurs.findById(utilisateurId)
                .orElseThrow(() -> notFound("Utilisateur introuvable"));
        LocalDateTime maintenant = LocalDateTime.now(clock);
        List<String> parties = new ArrayList<>();
        parties.add("Maintenant : " + maintenant.format(MAINTENANT) + ".");
        parties.add(PortraitAthlete.complet(athlete, maintenant.toLocalDate()));
        if (athlete.getRole() == Role.ADMIN) parties.add("Administrateur : peut consulter les autres athlètes.");
        notesDurables(athlete).ifPresent(parties::add);
        seances(athlete, maintenant).ifPresent(parties::add);
        forme(athlete, maintenant.toLocalDate()).ifPresent(parties::add);
        nutrition(athlete, maintenant.toLocalDate()).ifPresent(parties::add);
        return String.join("\n", parties);
    }

    private Optional<String> notesDurables(Utilisateur athlete) {
        List<ChironMemoryNote> connues = notes.getRecent(athlete, NOTES);
        if (connues.isEmpty()) return Optional.empty();
        return Optional.of(connues.stream()
                .map(n -> "- #" + n.getId() + " " + Ecrits.enClair(n.getType()) + " : " + abrege(n.getContent()))
                .collect(joining("\n", "Notes durables :\n", "")));
    }

    private Optional<String> seances(Utilisateur athlete, LocalDateTime maintenant) {
        List<Seance> recentes = seances.findFaitesEntre(athlete.getUsername(),
                maintenant.minusDays(SEANCES_RECENTES_JOURS), maintenant.plusMinutes(1));
        String enCours = telephone.ouverte(athlete.getId())
                .map(ouverte -> surLeTelephone(ouverte.seance()))
                .or(() -> seances.findEnCours(athlete.getId()).map(ContexteAthleteServiceImpl::enCours))
                .orElse("");
        String faites = recentes.stream().filter(s -> s.getEndTime() != null).limit(SEANCES_RECENTES)
                .map(s -> "« " + s.getTitre() + " » " + Ecrits.jour(s.getStartTime().toLocalDate()))
                .collect(joining(", "));
        String dernieres = faites.isEmpty()
                ? "Aucune séance depuis " + SEANCES_RECENTES_JOURS + " jours."
                : "Dernières séances : " + faites + ".";
        return Optional.of(enCours.isEmpty() ? dernieres : enCours + "\n" + dernieres);
    }

    private static String surLeTelephone(SeanceTelephoneDto seance) {
        String exercices = seance.exercices().stream().map(ContexteAthleteServiceImpl::avancement)
                .collect(joining(" ; "));
        return "Séance ouverte dans l'application « " + seance.titre() + " » : "
                + (exercices.isEmpty() ? "aucun exercice" : exercices)
                + ". Détail avec lireSeanceEnCours, changements avec modifierSeanceEnCours.";
    }

    private static String avancement(ExerciceTelephoneDto exercice) {
        long faites = exercice.series().stream().filter(SerieTelephoneDto::faite).count();
        return exercice.nom() + " " + faites + "/" + exercice.series().size() + " séries";
    }

    private static String enCours(Seance seance) {
        String exercices = seance.getExercices().stream()
                .map(e -> EcritureSeance.nom(e) + " " + EcritureSeance.series(e)).collect(joining(" ; "));
        return "Séance en cours « " + seance.getTitre() + " », commencée le "
                + Ecrits.jour(seance.getStartTime().toLocalDate()) + " à "
                + seance.getStartTime().format(DateTimeFormatter.ofPattern("HH:mm")) + " : "
                + (exercices.isEmpty() ? "aucun exercice" : exercices) + ".";
    }

    private Optional<String> forme(Utilisateur athlete, LocalDate aujourdhui) {
        return ConseilDeForme
                .pour(recuperation.entre(athlete, aujourdhui.minusDays(JOURS_DE_FORME - 1L), aujourdhui))
                .map(conseil -> "Forme : " + conseil + ".");
    }

    private Optional<String> nutrition(Utilisateur athlete, LocalDate aujourdhui) {
        JourneeDto journee = journal.journee(athlete.getUsername(), aujourdhui);
        MacrosDto cible = journee.objectif();
        if (journee.consommations().isEmpty()) {
            return Optional.of("Nutrition du jour : rien de noté"
                    + (cible == null ? "." : ", cible " + Ecrits.macros(cible) + "."));
        }
        return Optional.of("Nutrition du jour : " + Ecrits.macros(journee.total())
                + (cible == null ? "." : " ; cible " + Ecrits.macros(cible) + "."));
    }

    private static String abrege(String note) {
        return note.length() > NOTE_LONGUEUR_MAX ? note.substring(0, NOTE_LONGUEUR_MAX) + "…" : note;
    }
}
