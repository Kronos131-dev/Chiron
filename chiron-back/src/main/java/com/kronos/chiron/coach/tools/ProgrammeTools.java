package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Retour;
import com.kronos.chiron.coach.tools.Acces.Nature;
import com.kronos.chiron.coach.tools.ModificationProgramme.Action;
import com.kronos.chiron.coach.tools.Resultat.Carte;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.programme.dto.PropositionSeanceDto;
import com.kronos.chiron.programme.service.ProgrammeService;
import com.kronos.chiron.salle.dto.SalleDto;
import com.kronos.chiron.salle.service.SalleService;
import com.kronos.chiron.seance.dto.ExerciceDto;
import com.kronos.chiron.seance.dto.SeanceDto;
import com.kronos.chiron.seance.dto.SerieDto;
import com.kronos.chiron.seance.mapper.SeanceMapper;
import com.kronos.chiron.seance.model.Exercice;
import com.kronos.chiron.seance.model.Seance;
import com.kronos.chiron.seance.persistence.PremiereFois;
import com.kronos.chiron.seance.persistence.SeanceRepository;
import com.kronos.chiron.seance.service.EcritureSeance;
import com.kronos.chiron.seance.service.Soulevement;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import dev.langchain4j.agent.tool.ToolMemoryId;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.temporal.ChronoUnit;
import java.util.ArrayList;
import java.util.Collections;
import java.util.Comparator;
import java.util.EnumSet;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;
import static java.util.stream.Collectors.joining;

@Component
@RequiredArgsConstructor
class ProgrammeTools implements Outillage {

    private static final int REPOS_MIN = 15;
    private static final int REPOS_MAX = 900;
    private static final int SERIES_MAX = 20;
    private static final int REPS_MAX = 1000;
    private static final double POIDS_MAX = 1000;
    private static final int TITRE_MAX = 120;
    private static final int SEMAINES_AVANT_ROTATION = 8;
    private static final int ALTERNATIVES = 2;
    private static final Set<TypeEquipement> A_CHARGER = EnumSet.of(TypeEquipement.MACHINE, TypeEquipement.POULIE,
            TypeEquipement.BARRE, TypeEquipement.HALTERES, TypeEquipement.KETTLEBELL);

    private final ProgrammeService programmes;
    private final ExerciceDefinitionService exercices;
    private final SeanceRepository seances;
    private final SalleService salles;
    private final SeanceMapper mapper;
    private final Bibliotheque bibliotheque;
    private final Athletes athletes;
    private final Clock clock;

    @Tool("Lit les programmes avec leur identifiant et, pour chaque exercice, sa position, ses séries, son repos et sa consigne. Indique aussi le programme à faire ensuite et les séances préparées qui attendent. À lire juste avant modifierProgramme.")
    @Acces(value = Nature.LECTURE, titre = "Lire les programmes")
    public Resultat lireProgrammes(@ToolMemoryId Tour tour,
            @P(value = "Ne garder que les programmes dont le nom contient ce texte", required = false) String nom,
            @P(value = "Nom d'un autre athlète au profil public ; vide pour l'utilisateur", required = false) String athlete) {
        Utilisateur vise = athletes.consultable(tour, athlete);
        boolean lesSiens = vise.getId().equals(tour.utilisateurId());
        List<Seance> trouves = nommes(
                lesSiens ? modifiables(vise.getUsername()) : programmes.getProgrammes(vise.getUsername()), nom);
        if (trouves.isEmpty()) return Resultat.lu("Aucun programme.");
        String liste = trouves.stream().map(mapper::toDto).map(ProgrammeTools::decrire).collect(joining("\n\n"));
        String suite = lesSiens
                ? programmes.getPropositions(vise.getUsername()).stream().filter(PropositionSeanceDto::suggeree)
                        .findFirst().map(p -> "\n\nÀ faire ensuite, d'après son cycle : « " + p.titre() + " ».")
                        .orElse("")
                : "";
        return Resultat.lu(liste + suite);
    }

    @Tool("Crée un programme réutilisable en un seul appel, avec tous ses exercices. Pour une séance à faire une seule fois, preparerSeance. Une liste vide crée un programme vide.")
    @Acces(value = Nature.ECRITURE, titre = "Créer un programme")
    public Resultat creerProgramme(@ToolMemoryId Tour tour, @P("Titre du programme") String titre,
            @P("Exercices dans l'ordre de la séance") List<ExerciceCible> exercices) {
        verifierLeTitre(titre);
        List<ExerciceCible> cibles = exercices == null ? List.of() : exercices;
        Bibliotheque.Choix choix = bibliotheque.choix();
        List<ExerciceDto> contenu = cibles.stream().map(cible -> creer(cible, choix)).toList();
        String username = athletes.de(tour).getUsername();
        SeanceDto cree = enregistrer(username, new SeanceDto(null, titre.strip(), null, null, null, 0, false, null,
                contenu));
        return Resultat.ecrit(
                "Programme créé, visible dans l'onglet Programmes.\n" + decrire(cree) + choix.rapprochements()
                        + sansChargeVisee(cibles, choix, "Dis à l'athlète de la trouver à la première séance."),
                new Carte("Programme « " + cree.titre() + " » créé", resumer(cree)),
                new Retour.ProgrammeCree(cree.id(), sansSonAuteur(cree)));
    }

    @Tool("Prépare une séance à faire une seule fois, avec tous ses exercices. L'athlète la trouve sur l'accueil de l'application, la lance et l'ajuste ; une fois faite, elle va dans son journal. Pour un entraînement à refaire chaque semaine, creerProgramme.")
    @Acces(value = Nature.ECRITURE, titre = "Préparer une séance")
    public Resultat preparerSeance(@ToolMemoryId Tour tour, @P("Titre court, ex. Jambes ou Haut du corps") String titre,
            @P("Exercices dans l'ordre de la séance") List<ExerciceCible> exercices,
            @P(value = "Nom de la salle où il la fera, tel qu'il figure dans lireSalles", required = false) String salle) {
        verifierLeTitre(titre);
        if (exercices == null || exercices.isEmpty()) throw badRequest("Donne au moins un exercice.");
        Bibliotheque.Choix choix = bibliotheque.choix();
        List<ExerciceDto> contenu = exercices.stream().map(cible -> creer(cible, choix)).toList();
        String username = athletes.de(tour).getUsername();
        Optional<SalleDto> lieu = Optional.ofNullable(salle).filter(nom -> !nom.isBlank())
                .map(nom -> Salles.exiger(salles, username, nom));
        List<Seance> dejaPretes = programmes.getPreparees(username);
        Seance preparee = programmes.preparerSeance(username, new SeanceDto(null, titre.strip(), null, null, null, 0,
                false, null, contenu, null, null, null, lieu.map(SalleDto::id).orElse(null), null));
        seances.flush();
        SeanceDto prete = mapper.toDto(preparee);
        return Resultat.ecrit(
                "Séance préparée, visible sur l'accueil de l'application"
                        + lieu.map(choisie -> " et prévue à « " + choisie.nom() + " »").orElse("") + ".\n"
                        + decrire(prete) + choix.rapprochements()
                        + sansChargeVisee(exercices, choix,
                                "L'application reprendra sa dernière charge ; s'il n'en a pas, il la trouvera sur place.")
                        + autresEnAttente(dejaPretes),
                new Carte("Séance « " + prete.titre() + " » préparée", resumer(prete)),
                new Retour.ProgrammeCree(prete.id(), sansSonAuteur(prete)));
    }

    @Tool("Modifie un programme existant ou une séance préparée, tous les changements en un seul appel. Lis d'abord lireProgrammes, décris le changement à l'athlète et attends son accord.")
    @Acces(value = Nature.DESTRUCTION, titre = "Modifier un programme")
    public Resultat modifierProgramme(@ToolMemoryId Tour tour,
            @P("Identifiant lu dans lireProgrammes") Long programmeId,
            @P("Changements à faire") List<ModificationProgramme> modifications) {
        if (modifications == null || modifications.isEmpty()) throw badRequest("Aucune modification donnée.");
        String username = athletes.de(tour).getUsername();
        SeanceDto avant = modifiables(username).stream()
                .filter(p -> p.getId().equals(programmeId)).findFirst().map(mapper::toDto)
                .orElseThrow(() -> notFound("Programme introuvable. Relis lireProgrammes."));
        Bibliotheque.Choix choix = bibliotheque.choix();
        List<ExerciceDto> apres = appliquer(avant.exercices(), modifications, choix);
        SeanceDto modifie = enregistrer(username, new SeanceDto(avant.id(), avant.titre(), avant.note(),
                avant.startTime(), avant.endTime(), avant.weekNumber(), false, null, apres));
        boolean preparee = estPreparee(modifie);
        return Resultat.ecrit(
                (preparee ? "Séance préparée modifiée.\n" : "Programme modifié.\n") + decrire(modifie)
                        + choix.rapprochements(),
                new Carte((preparee ? "Séance « " : "Programme « ") + modifie.titre()
                        + (preparee ? " » modifiée" : " » modifié"),
                        modifications.stream().map(m -> resumer(m, choix)).toList()),
                new Retour.ProgrammeModifie(sansSonAuteur(avant), sansSonAuteur(modifie)));
    }

    @Tool("Repère les exercices d'un programme pratiqués depuis plus de 8 semaines et propose des alternatives pour le même muscle et le même matériel.")
    @Acces(value = Nature.LECTURE, titre = "Proposer une rotation")
    public Resultat proposerRotation(@ToolMemoryId Tour tour,
            @P(value = "Nom du programme ; vide pour tous", required = false) String programme) {
        String username = athletes.de(tour).getUsername();
        Map<Long, ExerciceDefinition> fiches = new LinkedHashMap<>();
        nommes(programmes.getProgrammes(username), programme).stream().flatMap(p -> p.getExercices().stream())
                .map(Exercice::getDefinition)
                .filter(Objects::nonNull).forEach(fiche -> fiches.putIfAbsent(fiche.getId(), fiche));
        if (fiches.isEmpty()) return Resultat.lu("Aucun exercice de la bibliothèque dans ces programmes.");
        LocalDateTime seuil = LocalDateTime.now(clock).minusWeeks(SEMAINES_AVANT_ROTATION);
        List<PremiereFois> anciens = seances.findPremieresFois(username, fiches.keySet()).stream()
                .filter(p -> p.getPremiereFois().isBefore(seuil))
                .sorted(Comparator.comparing(PremiereFois::getPremiereFois)).toList();
        if (anciens.isEmpty()) {
            return Resultat.lu("Aucun exercice n'est pratiqué depuis plus de " + SEMAINES_AVANT_ROTATION
                    + " semaines : pas de rotation à prévoir.");
        }
        return Resultat.lu(anciens.stream().map(ancien -> rotation(fiches, ancien)).collect(joining("\n")));
    }

    private String rotation(Map<Long, ExerciceDefinition> fiches, PremiereFois ancien) {
        ExerciceDefinition fiche = fiches.get(ancien.getDefinitionId());
        long semaines = ChronoUnit.WEEKS.between(ancien.getPremiereFois().toLocalDate(), LocalDate.now(clock));
        String alternatives = fiche.getMusclePrincipal() == null || fiche.getTypeEquipement() == null
                ? ""
                : exercices.search(null, fiche.getMusclePrincipal().name(), fiche.getTypeEquipement().name(), null)
                        .stream().filter(e -> !fiches.containsKey(e.id())).limit(ALTERNATIVES).map(Bibliotheque::nom)
                        .collect(joining(", "));
        return "- " + fiche.nomAffiche() + " depuis " + semaines + " semaines"
                + (alternatives.isEmpty() ? "" : ", alternatives : " + alternatives);
    }

    private List<Seance> modifiables(String username) {
        return Stream.concat(programmes.getPreparees(username).stream(), programmes.getProgrammes(username).stream())
                .toList();
    }

    private static List<Seance> nommes(List<Seance> tous, String nom) {
        if (Ecrits.estVide(nom)) return tous;
        String cherche = normaliser(nom);
        List<Seance> trouves = tous.stream()
                .filter(p -> p.getTitre() != null && normaliser(p.getTitre()).contains(cherche)).toList();
        if (trouves.isEmpty()) {
            throw notFound("Aucun programme « " + nom.strip() + " ». Programmes existants : "
                    + tous.stream().map(Seance::getTitre).collect(joining(", ")) + ".");
        }
        return trouves;
    }

    private static List<ExerciceDto> appliquer(List<ExerciceDto> exercices, List<ModificationProgramme> modifications,
            Bibliotheque.Choix choix) {
        List<List<ExerciceDto>> places = new ArrayList<>();
        for (ExerciceDto exercice : exercices)
            places.add(new ArrayList<>(List.of(exercice)));
        List<List<ExerciceDto>> avantChaquePlace = new ArrayList<>();
        for (int i = 0; i <= exercices.size(); i++)
            avantChaquePlace.add(new ArrayList<>());
        for (ModificationProgramme m : modifications) {
            if (m == null || m.action() == null) throw badRequest("Chaque modification demande une action.");
            verifierLeRepos(m.repos());
            if (m.action() == Action.AJOUTER) {
                int rang = m.position() == null
                        ? exercices.size()
                        : Math.clamp(m.position() - 1L, 0, exercices.size());
                avantChaquePlace.get(rang).add(ajoute(m, choix));
                continue;
            }
            int rang = placeDesignee(exercices, m);
            if (m.action() == Action.RETIRER) places.set(rang, List.of());
            else
                places.set(rang, List.of(change(exercices.get(rang), m, choix)));
        }
        List<ExerciceDto> resultat = new ArrayList<>();
        for (int i = 0; i <= exercices.size(); i++) {
            resultat.addAll(avantChaquePlace.get(i));
            if (i < exercices.size()) resultat.addAll(places.get(i));
        }
        if (resultat.isEmpty()) throw badRequest("Un programme garde au moins un exercice : rien n'a été modifié.");
        return resultat;
    }

    private static int placeDesignee(List<ExerciceDto> exercices, ModificationProgramme m) {
        Integer position = m.position();
        boolean bonnePlace = position != null && position >= 1 && position <= exercices.size()
                && m.nomActuel() != null
                && normaliser(m.nomActuel()).equals(normaliser(exercices.get(position - 1).nom()));
        if (!bonnePlace) {
            throw badRequest("La position " + position + " n'est pas « " + m.nomActuel()
                    + " ». Relis lireProgrammes : rien n'a été modifié.");
        }
        return position - 1;
    }

    private static ExerciceDto change(ExerciceDto avant, ModificationProgramme m, Bibliotheque.Choix choix) {
        ExerciceDefinitionDto fiche = null;
        if (m.action() == Action.REMPLACER) {
            if (Ecrits.estVide(m.exercice())) throw badRequest("Donne le nom du nouvel exercice.");
            fiche = choix.exiger(m.exercice());
        }
        boolean parDefaut = fiche == null ? avant.unilateral() : fiche.unilateral();
        boolean unilateral = m.unCoteALaFois() == null ? parDefaut : m.unCoteALaFois();
        boolean memeFaconDeNoter = fiche == null && unilateral == avant.unilateral();
        return new ExerciceDto(null, fiche == null ? avant.nom() : Bibliotheque.nom(fiche),
                m.consigne() == null ? avant.commentaire() : m.consigne().strip(),
                fiche == null ? avant.exerciceDefinitionId() : fiche.id(),
                m.series() == null || m.series().isEmpty() ? avant.series() : enSeries(m.series()),
                avant.blockId(), avant.blockType(), null, null, unilateral,
                m.repos() == null ? avant.reposSecondes() : m.repos(), memeFaconDeNoter ? avant.charges() : null);
    }

    private static ExerciceDto ajoute(ModificationProgramme m, Bibliotheque.Choix choix) {
        if (Ecrits.estVide(m.exercice())) throw badRequest("Donne le nom de l'exercice à ajouter.");
        if (m.series() == null || m.series().isEmpty()) {
            throw badRequest("Donne les séries de « " + m.exercice() + " ».");
        }
        ExerciceDefinitionDto fiche = choix.exiger(m.exercice());
        return new ExerciceDto(null, Bibliotheque.nom(fiche), m.consigne(), fiche.id(), enSeries(m.series()), null,
                null, null, null, m.unCoteALaFois() == null ? fiche.unilateral() : m.unCoteALaFois(), m.repos());
    }

    private static ExerciceDto creer(ExerciceCible cible, Bibliotheque.Choix choix) {
        if (cible == null || Ecrits.estVide(cible.nom())) throw badRequest("Un exercice n'a pas de nom.");
        if (cible.series() == null || cible.series() < 1 || cible.series() > SERIES_MAX) {
            throw badRequest("Donne entre 1 et " + SERIES_MAX + " séries pour « " + cible.nom() + " ».");
        }
        verifierLeRepos(cible.repos());
        ExerciceDefinitionDto fiche = choix.exiger(cible.nom());
        SerieCible serie = new SerieCible(cible.reps(), cible.poids());
        return new ExerciceDto(null, Bibliotheque.nom(fiche), cible.consigne(), fiche.id(),
                enSeries(Collections.nCopies(cible.series(), serie)), null, null, null, null, fiche.unilateral(),
                cible.repos());
    }

    private static String autresEnAttente(List<Seance> dejaPretes) {
        if (dejaPretes.isEmpty()) return "";
        return "\nDéjà préparées et pas encore faites : "
                + dejaPretes.stream().map(s -> "« " + s.getTitre() + " » (#" + s.getId() + ")").collect(joining(", "))
                + ".";
    }

    private static void verifierLeTitre(String titre) {
        if (Ecrits.estVide(titre) || titre.strip().length() > TITRE_MAX) {
            throw badRequest("Donne un titre de " + TITRE_MAX + " caractères au plus.");
        }
    }

    private static boolean estPreparee(SeanceDto seance) {
        return Boolean.TRUE.equals(seance.preparee());
    }

    private static String sansChargeVisee(List<ExerciceCible> cibles, Bibliotheque.Choix choix, String suite) {
        String sansCharge = cibles.stream().filter(cible -> cible.poids() == null || cible.poids() == 0)
                .map(cible -> choix.exiger(cible.nom())).filter(fiche -> A_CHARGER.contains(fiche.typeEquipement()))
                .map(Bibliotheque::nom).distinct().collect(joining(", "));
        return sansCharge.isEmpty() ? "" : "\nSans charge visée : " + sansCharge + ". " + suite;
    }

    private SeanceDto enregistrer(String username, SeanceDto programme) {
        Seance enregistre = programmes.sauvegarderProgramme(username, programme);
        seances.flush();
        return mapper.toDto(enregistre);
    }

    private static SeanceDto sansSonAuteur(SeanceDto p) {
        return new SeanceDto(p.id(), p.titre(), p.note(), p.startTime(), p.endTime(), p.weekNumber(), false, null,
                p.exercices());
    }

    private static List<SerieDto> enSeries(List<SerieCible> series) {
        if (series.size() > SERIES_MAX) throw badRequest("Vingt séries au plus par exercice.");
        return series.stream().map(ProgrammeTools::enSerie).toList();
    }

    private static SerieDto enSerie(SerieCible serie) {
        if (serie == null || serie.reps() == null || serie.reps() < 1 || serie.reps() > REPS_MAX) {
            throw badRequest("Chaque série demande un nombre de répétitions réaliste.");
        }
        double poids = serie.poids() == null ? 0 : serie.poids();
        if (poids < 0 || poids > POIDS_MAX) throw badRequest("Poids impossible : " + poids + " kg.");
        return new SerieDto(poids, serie.reps(), null, null, null, null, null, null, null, null);
    }

    private static void verifierLeRepos(Integer secondes) {
        if (secondes != null && (secondes < REPOS_MIN || secondes > REPOS_MAX)) {
            throw badRequest("Le repos se donne entre " + REPOS_MIN + " et " + REPOS_MAX + " secondes.");
        }
    }

    private static String decrire(SeanceDto programme) {
        StringBuilder texte = new StringBuilder((estPreparee(programme) ? "Séance préparée #" : "Programme #")
                + programme.id() + " « " + programme.titre() + " »");
        if (programme.exercices().isEmpty()) texte.append("\nVide.");
        int position = 1;
        for (ExerciceDto exercice : programme.exercices()) {
            texte.append("\n").append(position++).append(". ").append(exercice.nom()).append(" : ")
                    .append(series(exercice));
            String convention = Soulevement.convention(exercice.charges() == null ? 1 : exercice.charges(),
                    exercice.unilateral(), null);
            if (!convention.isEmpty()) texte.append(" (").append(convention).append(")");
            if (exercice.reposSecondes() != null) {
                texte.append(", repos ").append(exercice.reposSecondes()).append(" s");
            }
            if (exercice.blockType() != null) texte.append(", bloc ").append(exercice.blockType());
            if (!Ecrits.estVide(exercice.commentaire())) {
                texte.append(", consigne : ").append(exercice.commentaire().strip());
            }
        }
        return texte.toString();
    }

    private static List<String> resumer(SeanceDto programme) {
        return programme.exercices().stream().map(e -> e.nom() + " : " + series(e)).toList();
    }

    private static String resumer(ModificationProgramme m, Bibliotheque.Choix choix) {
        return switch (m.action()) {
            case AJOUTER -> "Ajouté : " + Bibliotheque.nom(choix.exiger(m.exercice()));
            case RETIRER -> "Retiré : " + m.nomActuel().strip();
            case REMPLACER -> m.nomActuel().strip() + " → " + Bibliotheque.nom(choix.exiger(m.exercice()));
            case REGLER -> "Réglé : " + m.nomActuel().strip();
        };
    }

    private static String series(ExerciceDto exercice) {
        Map<String, Integer> groupes = new LinkedHashMap<>();
        exercice.series().forEach(serie -> groupes.merge(ecrire(serie), 1, Integer::sum));
        return groupes.entrySet().stream()
                .map(g -> (g.getValue() > 1 ? g.getValue() + " × " : "") + g.getKey())
                .collect(joining(", "));
    }

    private static String ecrire(SerieDto serie) {
        if (serie.dureeMin() != null) return EcritureSeance.nombre(serie.dureeMin()) + " min";
        return EcritureSeance.charge(serie.reps() == null ? 0 : serie.reps(),
                serie.poids() == null ? 0 : serie.poids());
    }
}
