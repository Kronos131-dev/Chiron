package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.model.SourceAliment;

import java.util.List;
import java.util.regex.Pattern;

import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

// WHY: la table Ciqual importée ne garde que des produits crus ou secs. Une masse pesée dans l'assiette
// doit être ramenée au cru, sinon 200 g de riz cuit compteraient deux fois et demie leurs calories.
public final class Cuisson {

    private static final Pattern PESE_CRU = Pattern.compile("\\b(crue?s?|secs?|seches?)\\b");
    private static final double AUCUNE_PERTE = 1;
    private static final List<Rendement> RENDEMENTS = List.of(
            new Rendement("^(pates|vermicelles).*\\bfraiches\\b", 1.8),
            new Rendement("^(riz|pates|vermicelles|semoule|quinoa|boulgour|ble|orge|epeautre|sarrasin|frik|avoine"
                    + "|millet|mil|sorgho|seigle|amarante|melange de cereales)\\b", 2.5),
            new Rendement("^(lentille|pois chiche|pois casse|haricot|feve|lupin)\\b.*\\b(sec|seche)\\b", 2.4),
            new Rendement("^oeuf", AUCUNE_PERTE));
    private static final String CHAIRS = "viandes, oeufs, poissons";
    private static final double RENDEMENT_DES_CHAIRS = 0.75;

    private Cuisson() {
    }

    public static double masseCrue(AlimentDto aliment, double grammesCuits) {
        double crus = grammesCuits / rendement(aliment);
        return crus > 10 ? Math.round(crus) : crus;
    }

    public static boolean change(AlimentDto aliment) {
        return rendement(aliment) != AUCUNE_PERTE;
    }

    public static boolean gonfle(AlimentDto aliment) {
        return rendement(aliment) > AUCUNE_PERTE;
    }

    private static double rendement(AlimentDto aliment) {
        if (aliment.source() != SourceAliment.CIQUAL) return AUCUNE_PERTE;
        String nom = normaliser(aliment.nom());
        if (!PESE_CRU.matcher(nom).find()) return AUCUNE_PERTE;
        return RENDEMENTS.stream().filter(r -> r.motif().matcher(nom).find()).findFirst().map(Rendement::facteur)
                .orElse(CHAIRS.equals(aliment.groupe()) ? RENDEMENT_DES_CHAIRS : AUCUNE_PERTE);
    }

    private record Rendement(Pattern motif, double facteur) {

        Rendement(String motif, double facteur) {
            this(Pattern.compile(motif), facteur);
        }
    }
}
