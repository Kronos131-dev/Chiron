package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.service.EffortMusculaire;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.ExerciceRepository;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.seance.service.ProgressionExercice;
import com.kronos.chiron.seance.service.Soulevement;
import com.kronos.chiron.stats.dto.MuscleRecuperationDto;
import com.kronos.chiron.stats.service.RecuperationService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Limit;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.EnumMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.function.Function;

import static com.kronos.chiron.coach.tools.Ecrits.enClair;
import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static java.util.stream.Collectors.joining;
import static java.util.stream.Collectors.toMap;

@Component
@RequiredArgsConstructor
class ExerciceTools implements Outillage {

    private static final int PASSAGES_PAR_DEFAUT = 5;
    private static final int PASSAGES_MAX = 100;
    private static final int HOMONYMES_ESSAYES = 6;
    private static final int RECHERCHE_MAX = 10;
    private static final int LISTE_MAX = 350;
    private static final int MEMOIRE_DES_MUSCLES_JOURS = 90;

    private final ExerciceRepository passages;
    private final SeanceRepository seances;
    private final ExerciceDefinitionService exercices;
    private final RecuperationService recuperation;
    private final SalleService salles;
    private final Athletes athletes;
    private final Clock clock;

    @Tool("Lit tout ce que l'athlète a fait sur un exercice : derniers passages, record, tendance et progression conseillée pour la prochaine fois.")
    @Acces(value = Nature.LECTURE, titre = "Lire un exercice")
    public Resultat lireExercice(@ToolMemoryId Tour tour,
            @P("Nom de l'exercice, ou son identifiant « #456 »") String exercice,
            @P(value = "Nombre de passages à détailler, 5 par défaut, 100 au plus", required = false) Integer nbPassages) {
        if (Ecrits.estVide(exercice)) throw badRequest("Précise le nom de l'exercice.");
        Utilisateur athlete = athletes.de(tour);
        List<Exercice> faits = passagesDe(athlete.getUsername(), exercice.strip());
        if (faits.isEmpty()) {
            return Resultat.lu("Aucun passage sur « " + nomLisible(exercice.strip()) + " » dans le carnet.");
        }
        List<Exercice> termines = faits.stream()
                .filter(e -> e.getSeance().getEndTime() != null && !e.getSeries().isEmpty()).toList();
        int detailles = Ecrits.fenetre(nbPassages, PASSAGES_PAR_DEFAUT, PASSAGES_MAX);
        StringBuilder texte = new StringBuilder(EcritureSeance.nom(faits.getFirst())).append(", ")
                .append(faits.size() == PASSAGES_MAX ? "au moins " : "").append(faits.size()).append(" passage(s) :");
        Map<Long, String> lieux = lieux(athlete, faits.getFirst());
        faits.stream().limit(detailles).forEach(e -> texte.append("\n- ").append(passage(e, lieux)));
        ajouterLeRecord(texte, faits);
        ProgressionExercice.tendance(termines).ifPresent(t -> texte.append("\nTendance sur ").append(t.passages())
                .append(" passages : ").append(Ecrits.dixieme(t.ancienne())).append(" → ")
                .append(Ecrits.dixieme(t.recente())).append(t.enCharge() ? " kg de 1RM estimé" : " reps")
                .append(" (").append(Ecrits.signe(t.variationPct())).append(" %), ").append(t.diagnostic())
                .append("."));
        if (!termines.isEmpty() && !estCardio(termines.getFirst())) {
            texte.append("\nProchaine fois : ").append(ProgressionExercice.prochaineFois(termines.getFirst()))
                    .append(lieu(termines.getFirst(), lieux)).append(".");
        }
        if (!lieux.isEmpty()) {
            texte.append("\nSur une machine ou une poulie, les charges ne se comparent qu'au sein d'une même salle.");
        }
        return Resultat.lu(texte.toString());
    }

    @Tool("Lit le travail par groupe musculaire : séries et séances sur la période, dernier entraînement, récupération, muscles oubliés.")
    @Acces(value = Nature.LECTURE, titre = "Lire les muscles")
    public Resultat lireMuscles(@ToolMemoryId Tour tour,
            @P(value = "Période en jours, 7 par défaut", required = false) Integer nbJours) {
        Utilisateur athlete = athletes.de(tour);
        int fenetre = Ecrits.fenetre(nbJours, 7, 365);
        LocalDateTime maintenant = LocalDateTime.now(clock);
        LocalDateTime debut = LocalDate.now(clock).minusDays(fenetre - 1L).atStartOfDay();
        List<Seance> faites = seances.findFaitesEntre(athlete.getUsername(),
                maintenant.minusDays(Math.max(fenetre, MEMOIRE_DES_MUSCLES_JOURS)), maintenant.plusMinutes(1));
        Map<MuscleGroup, Travail> travaux = new EnumMap<>(MuscleGroup.class);
        for (Seance seance : faites) {
            boolean dansLaPeriode = !seance.getStartTime().isBefore(debut);
            EffortMusculaire.seriesParMuscle(seance.getExercices()).forEach((muscle, series) -> travaux
                    .merge(muscle, new Travail(dansLaPeriode ? series : 0, dansLaPeriode ? 1 : 0,
                            seance.getStartTime()), Travail::plus));
        }
        Map<String, MuscleRecuperationDto> fatigues = recuperation.getRecuperation(athlete.getUsername()).stream()
                .collect(toMap(MuscleRecuperationDto::muscle, Function.identity()));
        String detail = travaux.entrySet().stream()
                .sorted(Map.Entry.comparingByValue(Comparator.comparingDouble(Travail::series).reversed()))
                .map(e -> "- " + ligne(e.getKey(), e.getValue(), fatigues.get(e.getKey().name())))
                .collect(joining("\n"));
        String oublies = Arrays.stream(MuscleGroup.values())
                .filter(m -> m != MuscleGroup.CARDIO && (!travaux.containsKey(m) || travaux.get(m).series() == 0))
                .map(Ecrits::enClair).collect(joining(", "));
        return Resultat.lu("Travail sur " + fenetre + " jours (un muscle secondaire compte pour une demi-série) :\n"
                + (detail.isEmpty() ? "Aucune séance." : detail)
                + (oublies.isEmpty() ? "" : "\nPas travaillés sur la période : " + oublies + "."));
    }

    @Tool("Cherche dans la bibliothèque d'exercices, par nom ou par critères. Rend les identifiants, et la fiche complète du meilleur résultat quand un nom est donné. Un identifiant « #456 » remplace le nom de l'exercice dans tous les outils. Pour reconnaître une machine photographiée, donne le matériel sans nom.")
    @Acces(value = Nature.LECTURE, titre = "Chercher un exercice")
    public Resultat chercherExercices(@ToolMemoryId Tour tour,
            @P(value = "Nom, mots du nom ou identifiant « #456 »", required = false) String texte,
            @P(value = "Muscle principal", required = false) MuscleGroup muscle,
            @P(value = "Matériel", required = false) TypeEquipement materiel,
            @P(value = "Difficulté", required = false) NiveauDifficulte difficulte) {
        if (Ecrits.estVide(texte) && muscle == null && materiel == null && difficulte == null) {
            throw badRequest("Donne un nom ou au moins un critère.");
        }
        if (Ecrits.estVide(texte) && tour.origine() == Origine.ASSISTANT) {
            return Resultat.lu(listeComplete(muscle, materiel, difficulte));
        }
        List<ExerciceDefinitionDto> trouves = Optional.ofNullable(texte).flatMap(Bibliotheque::identifiant)
                .map(id -> List.of(exercices.getById(id)))
                .orElseGet(() -> exercices.search(Ecrits.estVide(texte) ? null : texte.strip(), nom(muscle),
                        nom(materiel), nom(difficulte)));
        if (trouves.isEmpty()) return Resultat.lu("Aucun exercice ne correspond.");
        String liste = trouves.stream().limit(RECHERCHE_MAX).map(ExerciceTools::enUneLigne).collect(joining("\n"));
        String suite = trouves.size() > RECHERCHE_MAX ? "\n… et d'autres : ajoute un critère." : "";
        return Resultat.lu(liste + suite + (Ecrits.estVide(texte) ? "" : "\n\n" + fiche(trouves.getFirst())));
    }

    // WHY: les noms écrits sur les machines ne figurent souvent pas dans la bibliothèque, ou y désignent un
    // autre exercice. L'assistant, qui voit la photo, reconnaît donc le mouvement dans la liste entière.
    private String listeComplete(MuscleGroup muscle, TypeEquipement materiel, NiveauDifficulte difficulte) {
        List<ExerciceCatalogueDto> retenus = exercices.catalogue().stream()
                .filter(e -> muscle == null || e.musclePrincipal() == muscle)
                .filter(e -> materiel == null || e.typeEquipement() == materiel)
                .filter(e -> difficulte == null || e.difficulte() == difficulte)
                .toList();
        if (retenus.isEmpty()) return "Aucun exercice ne correspond.";
        int masques = retenus.size() - LISTE_MAX;
        return retenus.size() + " exercices, du plus au moins pratiqué :\n"
                + retenus.stream().limit(LISTE_MAX).map(Bibliotheque::enUneLigne).collect(joining("\n"))
                + (masques > 0 ? "\n… et " + masques + " autres : ajoute un critère." : "");
    }

    // WHY: « squat » désigne la fiche la plus connue, mais l'athlète fait peut-être le sien à la Smith.
    // On retient la première fiche voisine qu'il a réellement pratiquée.
    private List<Exercice> passagesDe(String username, String nom) {
        Limit limite = Limit.of(PASSAGES_MAX);
        Optional<Long> identifiant = Bibliotheque.identifiant(nom);
        if (identifiant.isPresent()) return passages.findDerniersPassages(username, identifiant.get(), limite);
        for (ExerciceDefinitionDto fiche : exercices.search(nom, null, null, null).stream().limit(HOMONYMES_ESSAYES)
                .toList()) {
            List<Exercice> faits = passages.findDerniersPassages(username, fiche.id(), limite);
            if (!faits.isEmpty()) return faits;
        }
        return passages.findDerniersPassagesHorsBibliotheque(username, nom, limite);
    }

    private String nomLisible(String exercice) {
        return Bibliotheque.identifiant(exercice).map(exercices::getById).map(Bibliotheque::nom).orElse(exercice);
    }

    private static void ajouterLeRecord(StringBuilder texte, List<Exercice> faits) {
        ProgressionExercice.record(faits).ifPresentOrElse(
                sommet -> texte.append("\nRecord : ").append(EcritureSeance.serie(sommet.serie())).append(" le ")
                        .append(Ecrits.jour(sommet.exercice().getSeance().getStartTime().toLocalDate()))
                        .append(", soit ").append(Ecrits.dixieme(sommet.unRepMax())).append(" kg de 1RM estimé.")
                        .append(memeNotation(sommet.exercice(), faits.getFirst())),
                () -> {
                    int reps = ProgressionExercice.repsMax(faits);
                    if (reps > 0) texte.append("\nMeilleure série : ").append(reps).append(" reps.");
                });
    }

    private static String memeNotation(Exercice record, Exercice actuel) {
        return Soulevement.facteur(record) == Soulevement.facteur(actuel)
                ? ""
                : " Charge notée autrement ce jour-là : " + EcritureSeance.nom(record) + ".";
    }

    private Map<Long, String> lieux(Utilisateur athlete, Exercice exercice) {
        return exercice.getDefinition() != null && exercice.getDefinition().getTypeEquipement() != null
                && exercice.getDefinition().getTypeEquipement().changeSelonLaSalle()
                        ? salles.noms(athlete.getId())
                        : Map.of();
    }

    private static String lieu(Exercice exercice, Map<Long, String> lieux) {
        Long salle = exercice.getSeance().getSalleId();
        return salle == null || !lieux.containsKey(salle) ? "" : " à « " + lieux.get(salle) + " »";
    }

    private static String passage(Exercice exercice, Map<Long, String> lieux) {
        return Ecrits.jour(exercice.getSeance().getStartTime().toLocalDate()) + lieu(exercice, lieux)
                + (exercice.getSeance().getEndTime() == null ? " (séance en cours)" : "") + " : "
                + EcritureSeance.series(exercice)
                + (Ecrits.estVide(exercice.getCommentaire()) ? "" : " — " + exercice.getCommentaire().strip());
    }

    private static boolean estCardio(Exercice exercice) {
        return exercice.getSeries().stream().anyMatch(s -> s.getDureeMin() != null || s.getDistanceM() != null);
    }

    private String ligne(MuscleGroup muscle, Travail travail, MuscleRecuperationDto fatigue) {
        long jours = ChronoUnit.DAYS.between(travail.derniereFois().toLocalDate(), LocalDate.now(clock));
        return enClair(muscle) + " : " + EcritureSeance.nombre(travail.series()) + " séries en " + travail.seances()
                + " séance(s), dernière fois " + (jours == 0 ? "aujourd'hui" : "il y a " + jours + " j")
                + (fatigue == null || fatigue.pretDansHeures() == 0
                        ? ""
                        : ", récupéré dans " + fatigue.pretDansHeures() + " h");
    }

    private static String enUneLigne(ExerciceDefinitionDto e) {
        List<String> traits = new ArrayList<>();
        if (e.musclePrincipal() != null) traits.add(enClair(e.musclePrincipal()));
        if (e.typeEquipement() != null) traits.add(enClair(e.typeEquipement()));
        if (e.difficulte() != null) traits.add(enClair(e.difficulte()));
        return "#" + e.id() + " " + Bibliotheque.nom(e) + (traits.isEmpty() ? "" : " — " + String.join(", ", traits));
    }

    private static String fiche(ExerciceDefinitionDto e) {
        StringBuilder fiche = new StringBuilder("Fiche de « ").append(Bibliotheque.nom(e)).append(" »");
        String convention = Soulevement.convention(e.charges(), e.unilateral(), e.typeEquipement());
        if (!convention.isEmpty()) fiche.append(" (").append(convention).append(")");
        if (e.musclesSecondaires() != null && !e.musclesSecondaires().isEmpty()) {
            fiche.append("\nMuscles secondaires : ")
                    .append(e.musclesSecondaires().stream().map(Ecrits::enClair).collect(joining(", ")));
        }
        String execution = Ecrits.estVide(e.descriptionFr()) ? e.resumeFr() : e.descriptionFr();
        ajouter(fiche, "Mise en place", e.miseEnPlaceFr());
        ajouter(fiche, "Exécution", execution);
        ajouter(fiche, "Erreurs à éviter", e.erreursFr());
        return fiche.toString();
    }

    private static void ajouter(StringBuilder fiche, String titre, String texte) {
        if (!Ecrits.estVide(texte)) fiche.append("\n").append(titre).append(" : ").append(texte.strip());
    }

    private static String nom(Enum<?> critere) {
        return critere == null ? null : critere.name();
    }

    private record Travail(double series, int seances, LocalDateTime derniereFois) {

        Travail plus(Travail autre) {
            return new Travail(series + autre.series, seances + autre.seances,
                    derniereFois.isAfter(autre.derniereFois) ? derniereFois : autre.derniereFois);
        }
    }
}
