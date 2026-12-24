package com.kronos.chiron.nutrition.service;

import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

import static com.kronos.chiron.core.recherche.Rapprochement.motsUtiles;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

// WHY: « pomme » désigne huit lignes de la table Ciqual et « poulet » quinze. Cette liste dit laquelle un
// athlète a dans son assiette quand il ne précise rien ; un nom qui n'y est pas part à l'analyse.
public final class AlimentsCourants {

    private static final Set<String> ETATS = Set.of("cru", "crue", "sec", "seche", "cuit", "cuite", "vapeur", "eau",
            "grille", "grillee", "bouilli", "bouillie", "dur", "mollet", "raw", "dry", "cooked", "boiled", "grilled",
            "steamed");
    // WHY: ces poissons se mangent surtout en conserve, égouttés, et la table ne les a que frais. Mieux vaut
    // laisser l'analyse en décider que de compter du thon rouge cru pour une boîte au naturel.
    private static final Set<String> SURTOUT_EN_CONSERVE = Set.of("thon", "sardine", "maquereau", "mai", "anchoi");
    private static final Set<String> CUITS = Set.of("cuit", "cuite", "vapeur", "eau", "grille", "grillee", "bouilli",
            "bouillie", "dur", "mollet", "cooked", "boiled", "grilled", "steamed");
    private static final Set<String> SECS = Set.of("sec", "seche", "dry");
    private static final Set<String> CRUS = Set.of("cru", "crue", "sec", "seche", "raw", "dry");

    private static final List<Courant> LISTE = List.of(
            vrac("Riz blanc, cru", "riz", "riz blanc", "rice", "white rice"),
            vrac("Riz thaï ou basmati, cru", "riz basmati", "riz thaï", "riz thai", "basmati", "basmati rice"),
            vrac("Riz complet, cru", "riz complet", "brown rice"),
            vrac("Pâtes sèches, standard, crues", "pâtes", "spaghettis", "penne", "coquillettes", "macaronis",
                    "tagliatelles", "fusilli", "pasta"),
            vrac("Pâtes sèches, au blé complet, crues", "pâtes complètes", "whole wheat pasta"),
            vrac("Semoule de blé dur, crue", "semoule", "semolina"),
            vrac("Boulgour de blé, cru", "boulgour", "bulgur"),
            vrac("Avoine, crue", "flocons d'avoine", "avoine", "oats", "oatmeal"),
            vrac("Lentille, sèche (aliment moyen)", "lentilles", "lentils"),
            vrac("Pois chiche, sec", "pois chiches", "chickpeas"),
            vrac("Haricot rouge, sec", "haricots rouges", "kidney beans"),
            vrac("Haricot blanc, sec", "haricots blancs", "white beans"),
            vrac("Haricot vert, cru", "haricots verts", "green beans"),
            vrac("Petits pois, crus", "petits pois", "peas"),
            piece("Pomme de terre, sans peau, crue", 150, "pommes de terre", "patates", "potatoes", "potato"),
            piece("Patate douce, crue", 200, "patates douces", "sweet potato", "sweet potatoes"),
            vrac("Poulet, filet sans peau cru", "poulet", "filet de poulet", "blanc de poulet", "escalope de poulet",
                    "chicken", "chicken breast"),
            vrac("Dinde, escalope crue", "dinde", "escalope de dinde", "filet de dinde", "blanc de dinde", "turkey"),
            vrac("Boeuf, steak haché 5% MG cru", "steak haché 5", "steak haché 5 mg", "boeuf haché 5",
                    "viande hachée 5"),
            vrac("Boeuf, steak haché 15% MG cru", "steak haché 15", "steak haché 15 mg", "boeuf haché 15",
                    "viande hachée 15"),
            vrac("Saumon, élevage, cru", "saumon", "pavé de saumon", "salmon"),
            vrac("Thon, cru", "thon frais"),
            vrac("Cabillaud, cru", "cabillaud", "dos de cabillaud", "cod"),
            piece("Oeuf cru", 50, "oeufs", "oeufs entiers", "eggs", "egg"),
            piece("Oeuf, blanc (blanc d'oeuf), cru", 33, "blancs d'oeufs", "egg whites"),
            piece("Banane, chair sans peau, crue", 120, "bananes", "bananas"),
            piece("Pomme, chair et peau, crue", 150, "pommes", "apples", "apple"),
            piece("Poire, chair et peau, crue", 160, "poires", "pear", "pears"),
            piece("Orange, chair sans peau, sans pépins, crue", 140, "oranges"),
            piece("Clémentine ou mandarine, chair sans peau, sans pépins, crue", 70, "clémentines", "mandarines"),
            piece("Kiwi, chair sans peau, avec pépins, cru", 75, "kiwis"),
            piece("Avocat, chair sans peau, sans noyau, cru", 150, "avocats", "avocado", "avocados"),
            piece("Tomate sans précision, crue (aliment moyen)", 110, "tomates", "tomato", "tomatoes"),
            piece("Carotte, crue", 80, "carottes", "carrot", "carrots"),
            piece("Courgette, chair et peau, crue", 200, "courgettes", "zucchini"),
            piece("Concombre, chair et peau, cru", 300, "concombres", "cucumber"),
            vrac("Fraise, crue", "fraises", "strawberries"),
            vrac("Myrtille, crue", "myrtilles", "blueberries"),
            vrac("Champignon de Paris ou champignon de couche, cru", "champignons", "champignons de Paris",
                    "mushrooms"),
            vrac("Oignon, cru", "oignons", "onion", "onions"),
            vrac("Brocoli, cru", "brocolis", "broccoli"),
            vrac("Épinard, cru", "épinards", "spinach"),
            vrac("Amande, avec peau, sans sel ajouté", "amandes", "almonds"),
            vrac("Noix, cerneau, séchée", "noix", "cerneaux de noix", "walnuts"),
            vrac("Cacahuète, sans sel ajouté", "cacahuètes", "peanuts"),
            vrac("Lait demi-écrémé, UHT", "lait", "lait demi-écrémé", "milk"),
            vrac("Lait entier, UHT", "lait entier", "whole milk"),
            vrac("Lait écrémé, UHT", "lait écrémé", "skimmed milk"),
            cuillere("Huile d'olive vierge extra", 13.5, "huile d'olive", "olive oil"),
            cuillere("Huile de colza", 13.5, "huile de colza", "rapeseed oil"),
            cuillere("Huile de tournesol", 13.5, "huile de tournesol", "sunflower oil"),
            cuillere("Huile végétale (aliment moyen)", 13.5, "huile", "oil"),
            cuillere("Beurre à 80% MG minimum, doux", 21, "beurre", "butter"),
            cuillere("Miel", 21, "miel", "honey"),
            cuillere("Sucre blanc", 12, "sucre", "sugar"));
    private static final Map<String, Courant> PAR_NOM = parNom();

    private AlimentsCourants() {
    }

    public static Optional<Courant> nomme(String cle) {
        return Optional.ofNullable(PAR_NOM.get(cle));
    }

    public static boolean ambigu(String cle) {
        return SURTOUT_EN_CONSERVE.contains(cle);
    }

    public static List<String> nomsDansLaTable() {
        return LISTE.stream().map(Courant::nomDansLaTable).toList();
    }

    public static String cle(String nom) {
        return singuliers(nom).filter(mot -> !ETATS.contains(mot)).collect(Collectors.joining(" "));
    }

    public static String cleEntiere(String nom) {
        return singuliers(nom).collect(Collectors.joining(" "));
    }

    public static boolean ditCuit(String nom) {
        return !ditCru(nom) && singuliers(nom).anyMatch(CUITS::contains);
    }

    public static boolean ditCru(String nom) {
        return singuliers(nom).anyMatch(CRUS::contains);
    }

    public static boolean ditSec(String nom) {
        return singuliers(nom).anyMatch(SECS::contains);
    }

    private static Stream<String> singuliers(String nom) {
        return motsUtiles(normaliser(nom)).stream().map(AlimentsCourants::auSingulier);
    }

    private static String auSingulier(String mot) {
        return mot.length() > 3 && (mot.endsWith("s") || mot.endsWith("x")) ? mot.substring(0, mot.length() - 1) : mot;
    }

    private static Map<String, Courant> parNom() {
        Map<String, Courant> parNom = new HashMap<>();
        for (Courant courant : LISTE) {
            courant.noms().forEach(nom -> parNom.put(cle(nom), courant));
        }
        return Map.copyOf(parNom);
    }

    private static Courant vrac(String dansLaTable, String... noms) {
        return new Courant(dansLaTable, null, null, Arrays.asList(noms));
    }

    private static Courant piece(String dansLaTable, double grammes, String... noms) {
        return new Courant(dansLaTable, grammes, null, Arrays.asList(noms));
    }

    private static Courant cuillere(String dansLaTable, double grammesParCuillereASoupe, String... noms) {
        return new Courant(dansLaTable, null, grammesParCuillereASoupe, Arrays.asList(noms));
    }

    public record Courant(String nomDansLaTable, Double grammesLaPiece, Double grammesLaCuillere, List<String> noms) {
    }
}
