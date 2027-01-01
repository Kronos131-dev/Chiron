package com.kronos.chiron.coach.tools;

import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.Acces.Nature;
import dev.langchain4j.agent.tool.P;
import dev.langchain4j.agent.tool.Tool;
import org.springframework.stereotype.Component;

import java.util.EnumMap;
import java.util.Map;

@Component
class GuideTools implements Outillage {

    private static final Map<Partie, String> GUIDES = new EnumMap<>(Partie.class);

    static {
        GUIDES.put(Partie.APERCU,
                """
                        Chiron est un carnet de musculation avec un coach intégré.
                        - Le chat : raconte ta séance, ton repas ou ta pesée, je les écris dans ton carnet. Chaque écriture s'annule d'un geste.
                        - Les Annales : tes séances, semaine par semaine.
                        - Les Programmes : des séances réutilisables, avec supersets et bisets.
                        - Le Trésor : huit paliers, d'Éphèbe à Olympien, d'après ton rapport force sur poids.
                        - L'Agora : les autres athlètes, et ton coach s'il a accès à tes programmes.
                        - Nutrition : ton journal alimentaire, tes repas et ta semaine type.""");

        GUIDES.put(Partie.CHAT,
                """
                        Le chat comprend le langage courant, écrit ou dicté :
                        - « Développé couché, 3 séries de 8 à 80 » : j'enregistre, en ouvrant la séance au besoin.
                        - « Ce midi, 200 g de riz cuit et du poulet » : j'enregistre le repas.
                        - « Je pèse 82,4 » ou « j'ai dormi 5 heures » : je le note.
                        - « Mon record au squat ? » : je consulte ton historique.
                        Une carte montre ce que j'ai écrit, avec un bouton Annuler. Avant de supprimer ou de modifier un programme, je te \
                        demande ton accord.""");

        GUIDES.put(Partie.SEANCE,
                """
                        Pendant une séance, tu coches tes séries à l'écran ou tu parles au micro : « 8 à 80 », « pareil », « annule la \
                        dernière ». Les phrases simples sont comprises sur le téléphone, même sans réseau. Une question sur ta séance passe \
                        aussi par le micro. Le bouton + ouvre trois choix : parler, photographier la machine pour ajouter \
                        l'exercice qui s'y fait, ou choisir dans la liste. Un assistant relié à Chiron voit la séance ouverte et \
                        peut la modifier ; chaque changement s'affiche avec un bouton Annuler.
                        Une séance que je te prépare t'attend sur l'accueil. Elle se fait une fois, puis rejoint tes Annales sans passer \
                        par les Programmes.
                        La salle s'affiche sous le titre, et se change d'un geste. Sur une machine ou une poulie, tes dernières charges \
                        sont celles de cette salle, avec ton mieux toutes salles à côté. Mes salles, dans les réglages, garde les \
                        exercices faisables dans chacune et le repère de chaque machine. Les courbes, les records et les exports \
                        séparent aussi les salles pour ces machines.
                        L'icône caméra d'une série la filme ou y joint une vidéo de ton téléphone, 100 Mo au plus. Elle existe aussi \
                        dans tes Annales. La vidéo reste 90 jours et toi seul la vois. Un assistant relié à Chiron peut la regarder \
                        et commenter ta technique ; moi, je ne vois pas les vidéos.""");

        GUIDES.put(Partie.ANNALES,
                "Les Annales (icône livre dans le menu) regroupent toutes tes séances réellement effectuées,\n" +
                        "triées par semaine. Tu peux y revoir le volume total, cliquer sur une séance pour voir\n" +
                        "le détail (exos, séries, reps, poids). C'est ton historique de combat.");

        GUIDES.put(Partie.PROGRAMMES,
                "Les Programmes (icône liste) sont des templates de séances réutilisables.\n" +
                        "• « Nouveau programme » → tu ajoutes des exercices depuis la bibliothèque ou en libre.\n" +
                        "• Drag-and-drop pour réordonner.\n" +
                        "• Bouton 🔗 sur une carte exercice → choisis « Superset » ou « Biset » pour grouper\n" +
                        "  l'exo avec le suivant (ils s'enchaînent sans repos pendant la séance).\n" +
                        "• « Commencer » lance une vraie séance à partir du template.\n" +
                        "• En mode Coach, tu peux éditer le programme d'un autre athlète.");

        GUIDES.put(Partie.TRESOR,
                "Le Trésor est l'écran de progression. Il s'ouvre depuis ton avatar : Progrès, puis Rangs.\n" +
                        "Pour chaque grand exercice (développé, squat, soulevé de terre, tractions,\n" +
                        "dips), il calcule ton 1RM estimé puis un score DOTS adapté à ton poids de corps\n" +
                        "et à ton sexe, et te place sur une échelle de 8 paliers :\n" +
                        "  Novice : Éphèbe, Argonaute\n" +
                        "  Athlète : Hoplite, Myrmidon, Spartiate\n" +
                        "  Légende : Héros, Dieu, Olympien\n" +
                        "Renseigne ton poids corporel en haut de l'écran (et ton sexe dans ton profil) pour\n" +
                        "activer le barème adapté.\n" +
                        "Deux épreuves de course, le 5 km et le 10 km, se rangent sur la même échelle avec un\n" +
                        "barème selon le sexe. Là, on saisit un chrono et le palier se lit sur la vitesse\n" +
                        "moyenne — le poids corporel n'entre pas dans le calcul.");

        GUIDES.put(Partie.AGORA,
                "L'onglet Agora, dans la barre du bas, liste les autres athlètes. Tu peux :\n" +
                        "• Rendre ton profil public ou privé (paramètres).\n" +
                        "• Consulter le profil d'un athlète public : son palier, ses programmes, son volume.\n" +
                        "• Le nommer comme ton « Coach » : il pourra éditer tes programmes et voir tes\n" +
                        "  données même si ton profil est privé.");

        GUIDES.put(Partie.COACH,
                "Un Coach est un autre utilisateur de Chiron à qui tu donnes les droits d'éditer\n" +
                        "tes programmes. Tu choisis tes coachs dans les paramètres ou via leur profil.\n" +
                        "Inversement, si quelqu'un t'a nommé coach, tu verras dans son profil un bouton\n" +
                        "« Éditer » sur ses programmes : tu deviens responsable de sa planif.");

        GUIDES.put(Partie.NUTRITION,
                """
                        L'onglet Nutrition ouvre Olympus, qui fait partie de Chiron, avec le même compte : Bilan, Repas, Semaine, Objectifs.
                        - L'Oracle analyse un repas décrit, dicté ou photographié.
                        - Dans Repas, tu gardes tes repas habituels et tu les ajoutes à ta journée d'un geste. Les produits bruts se \
                        cherchent par leur nom. « Scanner un code-barres » ajoute un produit emballé.
                        - Dans Semaine, tu prévois ta semaine type.
                        Dans le chat, dis-moi ce que tu as mangé et je l'enregistre. Je lis aussi tes apports, tes objectifs et ton poids.""");

        GUIDES.put(Partie.SANTE,
                """
                        Si tu relies Google Health ou ta montre dans les réglages, je lis ton sommeil, ta fréquence cardiaque au repos, \
                        tes pas et tes activités. Ces mesures servent à adapter l'intensité de ta séance.""");

        GUIDES.put(Partie.RECUPERATION,
                """
                        Dis-moi comment tu te sens : sommeil, fatigue, courbatures, stress, énergie. Je le note, puis je croise ta \
                        forme, tes muscles récupérés et ton programme quand tu demandes quoi faire aujourd'hui.""");

        GUIDES.put(Partie.SUPERSETS,
                "Dans le builder de programme, à côté du bouton supprimer d'un exercice, tu as 🔗 :\n" +
                        "clique → choisis « Superset » (exos antagonistes) ou « Biset » (même muscle).\n" +
                        "L'exo et son suivant deviennent un groupe encadré dans la liste, étiqueté\n" +
                        "« SUPERSET A » ou « BISET A ». Pendant la séance, ces exos s'enchaînent sans repos.\n" +
                        "Bouton « Dissocier » dans l'en-tête du groupe pour le défaire.");

        GUIDES.put(Partie.ASSISTANTS,
                """
                        La page Assistants, dans les réglages, relie Chiron à un assistant externe plus puissant. Il lit et écrit dans \
                        le même carnet, et convient aux bilans de plusieurs mois, à la construction d'un cycle complet, à l'analyse d'une \
                        vidéo de mouvement ou à une séance bâtie sur les machines que tu photographies. Tu copies l'adresse de Chiron, \
                        tu l'ajoutes dans l'assistant, puis tu autorises l'accès. Tu peux le limiter à la lecture et le retirer à tout \
                        moment. Pour une vidéo filmée dans Chiron, demande-lui simplement « analyse ma dernière vidéo ».""");
    }

    @Tool("Explique une partie de l'application. À appeler avant de répondre à une question sur son fonctionnement.")
    @Acces(value = Nature.LECTURE, titre = "Expliquer l'application", pour = Origine.COACH)
    public Resultat expliquerFonctionnement(@P("Partie à expliquer ; APERCU en cas de doute") Partie partie) {
        return Resultat.lu(GUIDES.get(partie == null ? Partie.APERCU : partie));
    }

    enum Partie {
        APERCU, CHAT, SEANCE, ANNALES, PROGRAMMES, TRESOR, AGORA, COACH, NUTRITION, SANTE, RECUPERATION, SUPERSETS, ASSISTANTS
    }
}
