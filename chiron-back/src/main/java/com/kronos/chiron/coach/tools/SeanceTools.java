package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.model.Retour.SerieNotee;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.model.Serie;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.ClotureSeanceService;
import com.kronos.chiron.seance.service.DureeSeance;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.seance.service.ProgressionExercice;
import com.kronos.chiron.seance.service.SeanceTelephoneService;
import com.kronos.chiron.seance.service.Soulevement;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Component;
import org.springframework.web.ErrorResponseException;

import java.time.Clock;
import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.WeekFields;
import java.util.List;
import java.util.Locale;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Predicate;
import java.util.stream.Stream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.fautes;
import static com.kronos.chiron.core.recherche.Rapprochement.motsUtiles;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;
import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class SeanceTools implements Outillage {

    private static final Duration SEANCE_OUBLIEE = Duration.ofHours(12);
    private static final int SERIES_MAX = 30;
    private static final int REPS_MAX = 1000;
    private static final double POIDS_MAX = 1000;
    private static final int JOURS_PAR_DEFAUT = 30;
    private static final int PERIODE_MAX_JOURS = 730;
    private static final int SEANCES_DETAILLEES = 3;
    private static final Limit PASSAGES_COMPARES = Limit.of(50);

    private final SeanceRepository seances;
    private final ExerciceRepository passages;
    private final ExerciceDefinitionRepository definitions;
    private final Bibliotheque bibliotheque;
    private final ClotureSeanceService cloture;
    private final SalleService salles;
    private final SeanceTelephoneService telephone;
    private final Athletes athletes;
    private final Clock clock;

    @Tool("Ouvre une séance vide. Inutile avant enregistrerSeries, qui l'ouvre au besoin : à n'appeler que si l'athlète annonce sa séance ou lui donne un titre.")
    @Acces(value = Nature.ECRITURE, titre = "Démarrer une séance")
    public Resultat demarrerSeance(@ToolMemoryId Tour tour, @P("Titre court, ex. Push ou Jambes") String titre,
            @P(value = "Nom de la salle où il s'entraîne, s'il le dit", required = false) String salle) {
        refuserSiSurLeTelephone(tour);
        if (Ecrits.estVide(titre)) throw badRequest("Donne un titre à la séance.");
        Utilisateur athlete = athletes.de(tour);
        Optional<SalleDto> lieu = Optional.ofNullable(salle).filter(nom -> !nom.isBlank())
                .map(nom -> Salles.exiger(salles, athlete.getUsername(), nom));
        seances.findEnCours(athlete.getId()).ifPresent(cloture::abandonner);
        Seance nouvelle = nouvelle(athlete, titre.strip());
        lieu.map(SalleDto::id).ifPresent(nouvelle::setSalleId);
        Seance seance = seances.saveAndFlush(nouvelle);
        return Resultat.ecrit("Séance « " + seance.getTitre() + " » démarrée"
                + lieu.map(choisie -> " à « " + choisie.nom() + " »").orElse("") + ".",
                new Carte("Séance « " + seance.getTitre() + " » démarrée", List.of()),
                new Retour.SeanceDemarree(seance.getId()));
    }

    @Tool("Enregistre les séries d'un exercice dans la séance en cours, toutes en un seul appel. Ouvre la séance et ajoute l'exercice s'ils manquent.")
    @Acces(value = Nature.ECRITURE, titre = "Enregistrer des séries")
    public Resultat enregistrerSeries(@ToolMemoryId Tour tour,
            @P(value = "Nom de l'exercice ou identifiant « #456 » ; vide pour celui en cours", required = false) String exercice,
            @P("Une entrée par série faite, dans l'ordre : « 3 séries de 10 à 60 » donne 3 entrées. Poids noté comme l'exercice l'indique : par haltère, par côté, ou au total") List<SerieFaite> series) {
        refuserSiSurLeTelephone(tour);
        verifier(series);
        Utilisateur athlete = athletes.de(tour);
        Optional<Seance> ouverte = enCours(athlete);
        if (ouverte.isEmpty() && Ecrits.estVide(exercice)) throw badRequest("Précise le nom de l'exercice.");
        Seance seance = ouverte.orElseGet(() -> seances.save(nouvelle(athlete, "Séance libre")));

        int avant = seance.getExercices().size();
        Exercice vise = exerciceVise(athlete, seance, exercice);
        boolean exerciceCree = seance.getExercices().size() > avant;
        List<Serie> ajoutees = series.stream().map(SeanceTools::enSerie).toList();
        ajoutees.forEach(vise::addSerie);
        seances.flush();

        List<String> lignes = EcritureSeance.lignes(ajoutees);
        String texte = EcritureSeance.nom(vise) + " : " + String.join(", ", lignes)
                + " enregistré. Total sur l'exercice : "
                + vise.getSeries().size() + " série(s)." + (ouverte.isEmpty() ? " Séance ouverte." : "")
                + (exerciceCree ? rapprochement(vise, exercice) : "")
                + derniereFois(athlete, vise);
        return Resultat.ecrit(texte, new Carte(EcritureSeance.nom(vise), lignes),
                new Retour.SeriesAjoutees(seance.getId(), vise.getId(),
                        ajoutees.stream().map(SeanceTools::notee).toList(), exerciceCree, ouverte.isEmpty()));
    }

    @Tool("Corrige le poids ou les répétitions d'une série déjà enregistrée dans la séance en cours. Par défaut, la dernière série du dernier exercice.")
    @Acces(value = Nature.ECRITURE, titre = "Corriger une série", rejouable = true)
    public Resultat corrigerSerie(@ToolMemoryId Tour tour,
            @P(value = "Nom de l'exercice ; vide pour celui en cours", required = false) String exercice,
            @P(value = "Numéro de la série, 1 = première ; vide pour la dernière", required = false) Integer numero,
            @P(value = "Répétitions corrigées", required = false) Integer reps,
            @P(value = "Poids corrigé en kg", required = false) Double poids) {
        refuserSiSurLeTelephone(tour);
        if (reps == null && poids == null) throw badRequest("Donne le poids ou les répétitions à corriger.");
        Seance seance = enCours(athletes.de(tour))
                .orElseThrow(() -> conflict("Aucune séance en cours : rien à corriger."));
        if (seance.getExercices().isEmpty()) throw conflict("La séance en cours n'a pas encore d'exercice.");
        Exercice vise = Ecrits.estVide(exercice)
                ? seance.getExercices().getLast()
                : dansLaSeance(seance, exercice).orElseThrow(() -> absent(seance, exercice));
        int rang = numero == null ? vise.getSeries().size() : numero;
        if (rang < 1 || rang > vise.getSeries().size()) {
            throw badRequest(vise.getNom() + " compte " + vise.getSeries().size() + " série(s).");
        }
        Serie serie = vise.getSeries().get(rang - 1);
        SerieNotee avant = notee(serie);
        String ancienne = EcritureSeance.serie(serie);
        if (reps != null) serie.setNombreReps(borner(reps));
        if (poids != null) serie.setPoids(borner(poids));
        String ligne = "Série " + rang + " : " + ancienne + " → " + EcritureSeance.serie(serie);
        return Resultat.ecrit(vise.getNom() + ", " + ligne + ".", new Carte(vise.getNom(), List.of(ligne)),
                new Retour.SerieCorrigee(avant, notee(serie)));
    }

    @Tool("Termine la séance en cours et rend son bilan, comparé aux séances précédentes. Commente ce bilan en une ou deux phrases.")
    @Acces(value = Nature.ECRITURE, titre = "Terminer la séance")
    public Resultat terminerSeance(@ToolMemoryId Tour tour) {
        refuserSiSurLeTelephone(tour);
        Utilisateur athlete = athletes.de(tour);
        Seance seance = seances.findEnCours(athlete.getId())
                .orElseThrow(() -> conflict("Aucune séance en cours."));
        boolean vide = seance.getExercices().isEmpty();
        cloture.cloturer(seance);
        if (vide) {
            return Resultat.ecrit("La séance était vide : elle est effacée.", new Carte("Séance vide effacée",
                    List.of()), null);
        }
        String bilan = seance.getExercices().stream().map(e -> comparer(athlete, e)).collect(joining("\n"));
        return Resultat.ecrit("Séance terminée. " + resume(seance) + "\n" + bilan,
                new Carte("Séance « " + seance.getTitre() + " » terminée",
                        seance.getExercices().stream().map(e -> e.getNom() + " : " + EcritureSeance.series(e))
                                .toList()),
                null);
    }

    @Tool("Lit les séances faites sur une période, de la plus récente à la plus ancienne. Sans période : les 30 derniers jours.")
    @Acces(value = Nature.LECTURE, titre = "Lire les séances")
    public Resultat lireSeances(@ToolMemoryId Tour tour,
            @P(value = "Premier jour, AAAA-MM-JJ", required = false) String depuis,
            @P(value = "Dernier jour, AAAA-MM-JJ ; aujourd'hui par défaut", required = false) String jusquA,
            @P(value = "Ne garder que les séances dont le titre contient ce texte", required = false) String titre,
            @P(value = "true pour lire chaque série", required = false) Boolean detail,
            @P(value = "Nom d'un autre athlète au profil public ; vide pour l'utilisateur", required = false) String athlete) {
        Utilisateur vise = athletes.consultable(tour, athlete);
        LocalDate fin = Ecrits.lireJour(jusquA, LocalDate.now(clock));
        LocalDate debut = Ecrits.lireJour(depuis, fin.minusDays(JOURS_PAR_DEFAUT));
        if (debut.isAfter(fin)) throw badRequest("La période est à l'envers.");
        if (debut.plusDays(PERIODE_MAX_JOURS).isBefore(fin)) throw badRequest("Deux ans au plus par lecture.");
        String filtre = titre == null ? "" : normaliser(titre);
        List<Seance> faites = seances
                .findFaitesEntre(vise.getUsername(), debut.atStartOfDay(), fin.plusDays(1).atStartOfDay()).stream()
                .filter(s -> filtre.isEmpty() || normaliser(s.getTitre()).contains(filtre))
                .toList();
        String periode = "du " + Ecrits.jour(debut) + " au " + Ecrits.jour(fin);
        if (faites.isEmpty()) return Resultat.lu("Aucune séance " + periode + ".");
        boolean sesDonnees = vise.getId().equals(tour.utilisateurId());
        boolean complet = sesDonnees && (Boolean.TRUE.equals(detail) || faites.size() <= SEANCES_DETAILLEES);
        return Resultat.lu(faites.size() + " séance(s) " + periode + " :\n"
                + faites.stream().map(s -> complet ? detail(s) : resume(s) + " " + exercices(s))
                        .collect(joining("\n")));
    }

    private Optional<Seance> enCours(Utilisateur athlete) {
        LocalDateTime limite = LocalDateTime.now(clock).minus(SEANCE_OUBLIEE);
        Optional<Seance> ouverte = seances.findEnCours(athlete.getId());
        ouverte.filter(s -> s.getStartTime() != null && s.getStartTime().isBefore(limite))
                .ifPresent(cloture::abandonner);
        return ouverte.filter(s -> s.getStartTime() == null || !s.getStartTime().isBefore(limite));
    }

    // WHY: « squat » se trouve aussi dans « Front squat ». Un nom exact de la bibliothèque l'emporte donc
    // sur un exercice de la séance qui lui ressemble seulement.
    private Exercice exerciceVise(Utilisateur athlete, Seance seance, String nom) {
        if (Ecrits.estVide(nom)) {
            if (seance.getExercices().isEmpty()) throw badRequest("Précise le nom de l'exercice.");
            return seance.getExercices().getLast();
        }
        Optional<ExerciceDefinitionDto> fiche = bibliotheque.trouver(nom);
        boolean exacte = fiche.filter(f -> Bibliotheque.porteExactement(f, nom)).isPresent();
        return dansLaSeance(seance, mots -> mots.equals(motsUtiles(normaliser(nom))))
                .or(() -> fiche.flatMap(f -> seance.getExercices().stream()
                        .filter(e -> e.getDefinition() != null && e.getDefinition().getId().equals(f.id()))
                        .findFirst()))
                .or(() -> exacte ? Optional.empty() : dansLaSeance(seance, nom))
                .orElseGet(() -> ajouter(athlete, seance, Ecrits.capitale(nom.strip()), fiche));
    }

    private Exercice ajouter(Utilisateur athlete, Seance seance, String nom, Optional<ExerciceDefinitionDto> fiche) {
        ExerciceDefinition definition = fiche.flatMap(f -> definitions.findById(f.id())).orElse(null);
        Optional<Exercice> precedent = definition == null
                ? Optional.empty()
                : passages.findDerniersPassages(athlete.getUsername(), definition.getId(), Limit.of(1)).stream()
                        .findFirst();
        boolean unilateral = precedent.map(Exercice::isUnilateral)
                .orElse(definition != null && definition.isUnilateral());
        int rang = seance.getExercices().stream().mapToInt(Exercice::getDisplayOrder).max().orElse(-1) + 1;
        Exercice exercice = Exercice.builder()
                .nom(definition == null ? nom : definition.nomAffiche())
                .definition(definition)
                .unilateral(unilateral)
                .charges(precedent.map(Exercice::getCharges)
                        .orElseGet(() -> Soulevement.chargesParDefaut(definition, unilateral)))
                .startTime(LocalDateTime.now(clock))
                .displayOrder(rang)
                .build();
        seance.addExercice(exercice);
        return exercice;
    }

    private static Optional<Exercice> dansLaSeance(Seance seance, String nom) {
        Optional<Long> identifiant = Bibliotheque.identifiant(nom);
        if (identifiant.isPresent()) {
            return seance.getExercices().reversed().stream()
                    .filter(e -> e.getDefinition() != null && e.getDefinition().getId().equals(identifiant.get()))
                    .findFirst();
        }
        List<String> cherches = motsUtiles(normaliser(nom));
        if (cherches.isEmpty()) return Optional.empty();
        return dansLaSeance(seance, mots -> mots.equals(cherches))
                .or(() -> dansLaSeance(seance, mots -> fautes(cherches, mots) >= 0));
    }

    private static Optional<Exercice> dansLaSeance(Seance seance, Predicate<List<String>> correspond) {
        return seance.getExercices().reversed().stream()
                .filter(e -> nomsConnus(e).anyMatch(nom -> correspond.test(motsUtiles(normaliser(nom)))))
                .findFirst();
    }

    private static Stream<String> nomsConnus(Exercice exercice) {
        ExerciceDefinition fiche = exercice.getDefinition();
        if (fiche == null) return Stream.of(exercice.getNom());
        return Stream.concat(Stream.of(exercice.getNom(), fiche.getNomFr(), fiche.getNomEn()),
                fiche.getAlias().stream()).filter(Objects::nonNull);
    }

    private static String rapprochement(Exercice cree, String demande) {
        if (cree.getDefinition() == null) return " Exercice hors bibliothèque : pas d'analyse de progression.";
        if (Bibliotheque.identifiant(demande).isPresent()) return "";
        List<String> cherches = motsUtiles(normaliser(demande));
        return nomsConnus(cree).anyMatch(nom -> motsUtiles(normaliser(nom)).equals(cherches))
                ? ""
                : " « " + demande.strip() + " » n'existe pas tel quel : noté sous l'exercice le plus proche, dis-le.";
    }

    private String derniereFois(Utilisateur athlete, Exercice exercice) {
        List<Exercice> precedents = precedents(athlete, exercice);
        Optional<Exercice> comparable = comparables(precedents, exercice).stream().findFirst();
        String debut = comparable.isPresent() ? " La fois précédente (" : " Première fois dans cette salle. Ailleurs (";
        return comparable.or(() -> precedents.stream().findFirst())
                .map(e -> debut + Ecrits.jour(e.getSeance().getStartTime().toLocalDate()) + ") : "
                        + EcritureSeance.series(e) + ".")
                .orElse("");
    }

    private static List<Exercice> comparables(List<Exercice> precedents, Exercice exercice) {
        Long salle = exercice.getSeance().getSalleId();
        if (salle == null || !Soulevement.changeSelonLaSalle(exercice)) return precedents;
        return precedents.stream().filter(e -> salle.equals(e.getSeance().getSalleId())).toList();
    }

    private String comparer(Utilisateur athlete, Exercice exercice) {
        String ligne = "- " + EcritureSeance.nom(exercice) + " : " + EcritureSeance.series(exercice);
        List<Exercice> precedents = comparables(precedents(athlete, exercice), exercice);
        if (precedents.isEmpty()) return ligne;
        double aujourdhui = Soulevement.meilleur1Rm(exercice, Soulevement.facteur(exercice));
        double record = ProgressionExercice.record(precedents)
                .map(s -> Soulevement.meilleur1Rm(s.exercice(), Soulevement.facteur(exercice))).orElse(0.0);
        return ligne + " ; la fois précédente : " + EcritureSeance.series(precedents.getFirst())
                + (record > 0 && aujourdhui > record ? " ; NOUVEAU RECORD de force estimée" : "");
    }

    private List<Exercice> precedents(Utilisateur athlete, Exercice exercice) {
        if (exercice.getDefinition() == null) return List.of();
        return passages
                .findDerniersPassages(athlete.getUsername(), exercice.getDefinition().getId(), PASSAGES_COMPARES)
                .stream()
                .filter(e -> !e.getSeance().getId().equals(exercice.getSeance().getId()) && !e.getSeries().isEmpty())
                .toList();
    }

    private Seance nouvelle(Utilisateur athlete, String titre) {
        return Seance.builder()
                .titre(titre)
                .startTime(LocalDateTime.now(clock))
                .weekNumber(LocalDate.now(clock).get(WeekFields.of(Locale.FRANCE).weekOfWeekBasedYear()))
                .historique(true)
                .utilisateur(athlete)
                .build();
    }

    private static String detail(Seance seance) {
        return resume(seance) + seance.getExercices().stream()
                .map(e -> "\n  · " + EcritureSeance.nom(e) + " : " + EcritureSeance.series(e)
                        + (Ecrits.estVide(e.getCommentaire()) ? "" : " — " + e.getCommentaire().strip()))
                .collect(joining());
    }

    private static String resume(Seance seance) {
        double tonnage = seance.getExercices().stream().mapToDouble(Soulevement::tonnage).sum();
        int series = seance.getExercices().stream().mapToInt(e -> e.getSeries().size()).sum();
        String duree = seance.getEndTime() == null
                ? "en cours"
                : DureeSeance.de(seance).map(d -> d.toMinutes() + " min").orElse("durée inconnue");
        return Ecrits.jour(seance.getStartTime().toLocalDate()) + " « "
                + (seance.getTitre() == null ? "Sans nom" : seance.getTitre()) + " » : " + duree + ", " + series
                + " séries" + (tonnage > 0 ? ", " + Ecrits.entier(tonnage) + " kg soulevés" : "") + ".";
    }

    private static String exercices(Seance seance) {
        return seance.getExercices().stream().map(Exercice::getNom).collect(joining(", "));
    }

    private static void verifier(List<SerieFaite> series) {
        if (series == null || series.isEmpty()) throw badRequest("Donne au moins une série.");
        if (series.size() > SERIES_MAX) throw badRequest("Trente séries au plus par exercice.");
        for (SerieFaite serie : series) {
            if (serie == null || serie.reps() == null) throw badRequest("Chaque série demande ses répétitions.");
        }
    }

    private static Serie enSerie(SerieFaite faite) {
        return Serie.builder()
                .nombreReps(borner(faite.reps()))
                .poids(faite.poids() == null ? 0 : borner(faite.poids()))
                .commentaire(Ecrits.estVide(faite.commentaire()) ? null : faite.commentaire().strip())
                .build();
    }

    private static int borner(int reps) {
        if (reps < 1 || reps > REPS_MAX) throw badRequest("Nombre de répétitions impossible : " + reps + ".");
        return reps;
    }

    private static double borner(double poids) {
        if (poids < 0 || poids > POIDS_MAX) throw badRequest("Poids impossible : " + poids + " kg.");
        return poids;
    }

    private static SerieNotee notee(Serie serie) {
        return new SerieNotee(serie.getId(), serie.getPoids(), serie.getNombreReps());
    }

    private static ErrorResponseException absent(Seance seance, String nom) {
        return notFound("« " + nom + " » n'est pas dans la séance en cours, qui contient : " + exercices(seance) + ".");
    }

    // WHY: la séance ouverte sur le téléphone n'existe pas encore en base. L'écrire ici en créerait une
    // seconde, que l'envoi du téléphone doublerait à la fin.
    private void refuserSiSurLeTelephone(Tour tour) {
        if (!tour.seanceSurTelephone() && telephone.ouverte(tour.utilisateurId()).isEmpty()) return;
        throw conflict("Une séance est ouverte dans l'application : rien n'a été écrit. Lis-la avec "
                + "lireSeanceEnCours et change-la avec modifierSeanceEnCours. Seul l'athlète peut la terminer, "
                + "depuis l'application.");
    }
}
