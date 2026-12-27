package com.kronos.chiron.mcp.model;

import java.util.Arrays;
import java.util.List;
import java.util.Map;
import java.util.Optional;

public enum DemandePrete {

    BILAN_DE_LA_SEMAINE("bilan-semaine", "Bilan de la semaine",
            "Ce qui a progressé, ce qui manque et les priorités pour la suite.",
            List.of(new Precision("semaines", "Nombre de semaines de recul, 8 par défaut")),
            """
                    Fais le bilan de ma semaine d'entraînement.
                    1. Appelle lireContexte, puis lireBilan avec 8 semaines de recul, sauf si je précise un autre nombre.
                    2. Compare la dernière semaine complète à ma moyenne des précédentes : séances, volume, séries par \
                    muscle, records, calories et protéines face à ma cible, sommeil, forme, poids.
                    3. Dis-moi ce qui a progressé, ce que j'ai négligé, et ce qui explique quoi quand les chiffres le \
                    montrent vraiment.
                    4. Termine par trois priorités concrètes pour la semaine qui vient, dans l'ordre d'importance.
                    Reste court, cite les chiffres utiles et ne modifie rien."""),

    CONSTRUIRE_UN_PROGRAMME("construire-programme", "Construire un programme",
            "Un programme complet, calé sur ton niveau, ton matériel et tes dernières charges.",
            List.of(new Precision("objectif", "Force, muscle, perte de gras, une épreuve…"),
                    new Precision("seances", "Nombre de séances par semaine"),
                    new Precision("duree", "Durée d'une séance en minutes")),
            """
                    Construis-moi un programme d'entraînement.
                    1. Lis lireContexte, lireProfil, lireProgrammes, puis lireBilan sur 12 semaines.
                    2. Pour les mouvements principaux, lis lireExercice : pars de mes charges réelles, pas d'une moyenne.
                    3. Choisis les exercices avec chercherExercices, en respectant mon matériel et mes blessures. Utilise \
                    les noms de la bibliothèque.
                    4. Présente le programme en entier : chaque séance avec ses exercices, séries, répétitions, charge de \
                    départ et repos, le nombre de séries par muscle et par semaine, et la règle de progression.
                    5. Attends mon accord, puis crée chaque séance avec creerProgramme.
                    Pose-moi au plus deux questions, et seulement si la réponse change le programme."""),

    ANALYSER_UNE_VIDEO("analyser-video", "Analyser une vidéo",
            "La technique d'un mouvement filmé, comparée à tes séances et à tes vidéos précédentes.",
            List.of(new Precision("video", "Numéro de la vidéo dans Chiron, la dernière par défaut"),
                    new Precision("exercice", "Nom de l'exercice filmé"),
                    new Precision("charge", "Charge et répétitions")),
            """
                    Analyse la technique du mouvement que j'ai filmé. Si je joins une vidéo, prends celle-là ; sinon ouvre \
                    celle de Chiron avec regarderVideo. L'aperçu montre où sont les répétitions : redemande ensuite la \
                    première et la plus dure de près, avec depuis et jusquA. S'il n'y a aucune vidéo, demande-la-moi.
                    1. Lis la fiche avec chercherExercices, mes passages avec lireExercice et mes bilans précédents avec \
                    lireNotes.
                    2. Décris ce que tu vois répétition par répétition : amplitude, trajectoire, tempo, symétrie, gainage. \
                    Dis ce que l'angle ne montre pas.
                    3. Donne un point fort et deux corrections au plus, la plus importante d'abord, avec un repère \
                    concret à sentir pendant la série.
                    4. Compare au dernier bilan : ce qui est corrigé, ce qui persiste.
                    5. Conserve le bilan avec enregistrerBilanMouvement si l'accès le permet, en citant le numéro de la \
                    vidéo, puis dis si la charge doit \
                    monter, rester ou baisser."""),

    ANALYSER_UNE_ASSIETTE("analyser-assiette", "Analyser une assiette",
            "Un repas photographié ou décrit, pesé puis noté dans ton journal.",
            List.of(new Precision("repas", "Ce que la photo ne montre pas : huile, sauce, quantité")),
            """
                    Note le repas que je t'envoie en photo ou en texte. S'il n'y a ni l'un ni l'autre, demande-le.
                    1. Identifie chaque aliment et estime sa masse servie avec les repères visibles : assiette, couverts, \
                    main. Compte l'huile, le beurre et les sauces.
                    2. Vérifie les noms avec chercherAliments, en un seul appel.
                    3. Appelle enregistrerRepas une seule fois, avec cuit=true pour ce qui est pesé cuit.
                    4. Donne le total, la fourchette probable et ce qu'il me reste aujourd'hui.
                    5. Pose la question qui changerait le plus le total, s'il y en a une."""),

    PREPARER_LA_SEANCE("preparer-seance", "Préparer la séance",
            "La séance du jour, ajustée à ta récupération et à tes dernières charges.",
            List.of(new Precision("envie", "Muscle, type de séance ou contrainte du jour"),
                    new Precision("duree", "Temps disponible en minutes")),
            """
                    Prépare ma séance d'aujourd'hui.
                    1. Lis lireContexte, lireRecuperation, lireMuscles et lireProgrammes, qui indique le programme à faire \
                    ensuite.
                    2. Pour chaque exercice prévu, lis lireExercice et fixe la charge et les répétitions à viser d'après \
                    mes derniers passages.
                    3. Adapte si ma récupération est basse ou si un muscle n'est pas remis : moins de séries, moins de \
                    charge ou un autre exercice, et dis pourquoi.
                    4. Rends la séance prête à suivre : échauffement, exercices, séries × répétitions à la charge, repos.
                    5. Avec mon accord, envoie-la dans l'application avec preparerSeance.
                    Ne modifie aucun programme sans mon accord."""),

    SEANCE_AVEC_LES_MACHINES("seance-machines", "Séance avec les machines filmées",
            "Une séance ou un programme construit sur les machines de ta salle, en photo ou en vidéo.",
            List.of(new Precision("salle", "Nom de la salle"),
                    new Precision("objectif", "Muscles à travailler, force, muscle, reprise…"),
                    new Precision("duree", "Temps disponible en minutes"),
                    new Precision("format", "Une séance unique, ou un programme sur plusieurs jours")),
            """
                    Prépare mon entraînement avec les machines que je t'envoie en photo ou en vidéo. Si rien n'est joint, \
                    pars d'une salle déjà connue de lireSalles, ou demande-moi des photos.
                    1. Liste les machines que tu vois. Sépare les certaines des incertaines, et demande-moi une photo de \
                    l'étiquette quand le doute change la séance. N'invente aucune machine.
                    2. Retrouve chacune dans la bibliothèque : chercherExercices avec le matériel et sans nom rend la liste \
                    entière. Choisis d'après le mouvement et garde les identifiants.
                    3. Lis lireContexte, lireRecuperation et lireMuscles, puis lireExercice pour chaque machine retenue. \
                    Respecte mes blessures et ce qui n'a pas récupéré.
                    4. Présente la séance ou le programme : exercices, séries, répétitions, charge, repos. La charge vient \
                    de mes derniers passages ; sans passage, laisse-la vide et explique comment la trouver.
                    5. Attends mon accord. Garde d'abord les machines avec enregistrerSalle, sous le nom que je donne à la \
                    salle. Crée ensuite, avec les identifiants : preparerSeance pour une séance unique, creerProgramme pour \
                    chaque séance d'un programme.
                    Pose-moi au plus deux questions, et seulement si la réponse change la séance.""");

    private final String nom;
    private final String titre;
    private final String description;
    private final List<Precision> precisions;
    private final String texte;

    DemandePrete(String nom, String titre, String description, List<Precision> precisions, String texte) {
        this.nom = nom;
        this.titre = titre;
        this.description = description;
        this.precisions = precisions;
        this.texte = texte;
    }

    public static Optional<DemandePrete> nommee(String nom) {
        return Arrays.stream(values()).filter(demande -> demande.nom.equals(nom)).findFirst();
    }

    public String nom() {
        return nom;
    }

    public String titre() {
        return titre;
    }

    public String description() {
        return description;
    }

    public List<Precision> precisions() {
        return precisions;
    }

    public String texte(Map<String, String> valeurs) {
        StringBuilder complet = new StringBuilder(texte);
        for (Precision precision : precisions) {
            String valeur = valeurs.get(precision.nom());
            if (valeur == null || valeur.isBlank()) continue;
            complet.append("\nMa précision (").append(precision.nom()).append(") : ").append(valeur.strip());
        }
        return complet.toString();
    }

    public record Precision(String nom, String description) {
    }
}
