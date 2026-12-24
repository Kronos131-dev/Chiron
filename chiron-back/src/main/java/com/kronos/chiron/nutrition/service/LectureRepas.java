package com.kronos.chiron.nutrition.service;

import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.dto.QuestionRepasDto;
import com.kronos.chiron.nutrition.dto.RepasAnalyseDto;
import com.kronos.chiron.nutrition.dto.RepasDecrit;
import com.kronos.chiron.nutrition.dto.ReponseRepasDto;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import com.kronos.chiron.nutrition.service.AlimentsCourants.Courant;
import com.kronos.chiron.nutrition.service.HabitudesAlimentaires.Habitudes;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

// WHY: « 200 g de riz, 2 œufs » n'a pas besoin d'un modèle, et le lire ici répond en quelques
// millisecondes, gratuitement. Un seul mot incompris suffit à tout rendre : deviner coûterait plus cher
// à l'athlète que l'analyse.
@Component
@RequiredArgsConstructor
public class LectureRepas {

    private static final int LIGNES_MAX = 15;
    private static final double GRAMMES_MAX = 3000;
    private static final double ECART_QUI_COMPTE_KCAL = 100;
    private static final double CENTILITRE = 10;
    private static final double KILO = 1000;
    private static final double CAFE_PAR_SOUPE = 3;
    private static final Map<String, Double> EN_LETTRES = Map.ofEntries(Map.entry("un", 1.0), Map.entry("une", 1.0),
            Map.entry("deux", 2.0), Map.entry("trois", 3.0), Map.entry("quatre", 4.0), Map.entry("cinq", 5.0),
            Map.entry("six", 6.0), Map.entry("demi", 0.5), Map.entry("demie", 0.5), Map.entry("a", 1.0),
            Map.entry("an", 1.0), Map.entry("one", 1.0), Map.entry("two", 2.0), Map.entry("three", 3.0),
            Map.entry("four", 4.0), Map.entry("half", 0.5));
    private static final String NOMBRE = "\\d+(?:\\.\\d+)?|(?:une? demie?|" + String.join("|", EN_LETTRES.keySet())
            + ")\\b";
    private static final Set<String> OEUFS = Set.of("oeuf", "oeuf entier", "egg");
    private static final String UNITE = "kg|kilos?|gr?|grammes?|grams?|ml|cl|cas|cac|tbsp|tsp";
    private static final Pattern QUANTITE_DEVANT = Pattern
            .compile("^(?<nombre>" + NOMBRE + ")\\s*(?:(?<unite>" + UNITE
                    + ")\\b\\s*)?(?:(?:de|d|of)\\s+)?(?<nom>\\D.*)$");
    private static final Pattern QUANTITE_DERRIERE = Pattern
            .compile("^(?<nom>\\D.*?)\\s+(?<nombre>\\d+(?:\\.\\d+)?)\\s*(?<unite>" + UNITE + ")$");
    private static final Pattern SANS_QUANTITE = Pattern
            .compile("^(?:du|de la|des|de l|le|la|les|some)\\s+(?<nom>.+)$");
    private static final Pattern SEPARATION = Pattern.compile("\\s*(?:[,;+&\\n]|\\.\\s|\\bet\\b|\\bavec\\b|\\bpuis\\b"
            + "|\\bplus\\b|\\band\\b|\\bwith\\b)\\s*");
    private static final Pattern DECOR = Pattern.compile("\\b(j ai (mange|pris|bu)|je (mange|prends|bois)|i (ate|had)|"
            + "ce (matin|midi|soir)|a midi|hier (matin|midi|soir)|avant hier|hier|cet apres midi|"
            + "(au|pour le|en|a|for) (petit dej|petit dejeuner|dejeuner|gouter|collation|diner|breakfast|lunch|dinner)|"
            + "yesterday|tonight|this morning)\\b");
    private static final Pattern HABITUDE = Pattern.compile("^(mon |le |my )?(petit dej|petit dejeuner|dejeuner|gouter|"
            + "collation|diner|repas|breakfast|lunch|snack|dinner)? ?(habituel|usual|comme d habitude|d habitude|as usual)$");
    private static final Pattern COMME_HIER = Pattern.compile("^(pareil|la meme chose|same)? ?(comme|qu|que|as) "
            + "(hier|yesterday)( matin| midi| soir)?$");

    private static final Pattern VOYELLE = Pattern.compile("^[aeiouyhéèêâîôœ]");

    private final HabitudesAlimentaires habitudes;
    private final TableCiqual table;

    public Optional<RepasAnalyseDto> lire(RepasDecrit repas, Long utilisateurId) {
        String texte = simplifier(repas.texte());
        Habitudes siennes = habitudes.de(utilisateurId);
        List<Consommation> repris = repris(texte, repas, siennes);
        if (!repris.isEmpty())
            return Optional.of(new RepasAnalyseDto(repris.stream().map(this::reprise).toList(), null));
        String sansDecor = DECOR.matcher(texte).replaceAll(" ").replaceAll("\\s+", " ").strip();
        List<Lue> lues = new ArrayList<>();
        for (String morceau : SEPARATION.split(sansDecor)) {
            if (morceau.isBlank()) continue;
            Optional<Lue> lue = morceau(morceau.strip(), siennes);
            if (lue.isEmpty()) return Optional.empty();
            lues.add(lue.get());
        }
        if (lues.isEmpty() || lues.size() > LIGNES_MAX) return Optional.empty();
        return Optional.of(new RepasAnalyseDto(lues.stream().map(Lue::ligne).toList(),
                cruOuCuit(lues, siennes, repas.enAnglais())));
    }

    private static List<Consommation> repris(String texte, RepasDecrit repas, Habitudes siennes) {
        if (COMME_HIER.matcher(texte).matches()) return siennes.du(repas.jour().minusDays(1), repas.moment());
        if (HABITUDE.matcher(texte).matches()) return siennes.dernierRepas(repas.moment(), repas.jour());
        return List.of();
    }

    private LigneAnalyseeDto reprise(Consommation ancienne) {
        return LigneAnalyseeDto.builder().nom(ancienne.getAliment().getNom())
                .aliment(AlimentDto.de(ancienne.getAliment())).quantiteG(ancienne.getQuantiteG())
                .unite(ancienne.getUnite()).quantite(ancienne.getQuantite()).build();
    }

    private Optional<Lue> morceau(String morceau, Habitudes siennes) {
        Matcher devant = QUANTITE_DEVANT.matcher(morceau);
        if (devant.matches()) {
            return lire(devant.group("nom"), nombre(devant.group("nombre")), devant.group("unite"), siennes);
        }
        Matcher derriere = QUANTITE_DERRIERE.matcher(morceau);
        if (derriere.matches()) {
            return lire(derriere.group("nom"), nombre(derriere.group("nombre")), derriere.group("unite"), siennes);
        }
        Matcher sans = SANS_QUANTITE.matcher(morceau);
        return commeDHabitude(sans.matches() ? sans.group("nom") : morceau, siennes);
    }

    private Optional<Lue> lire(String nom, double nombre, String unite, Habitudes siennes) {
        String cle = AlimentsCourants.cle(nom);
        Optional<Courant> courant = AlimentsCourants.nomme(cle);
        Aliment aliment = reconnaitre(nom, cle, courant, siennes).orElse(null);
        if (aliment == null) return Optional.empty();
        if (unite == null) return compter(nom, aliment, nombre, courant.map(Courant::grammesLaPiece).orElse(null));
        if (unite.equals("cas") || unite.equals("tbsp") || unite.equals("cac") || unite.equals("tsp")) {
            return courant.map(Courant::grammesLaCuillere)
                    .flatMap(
                            soupe -> mesurer(nom, aliment, nombre, soupe, unite.equals("cas") || unite.equals("tbsp")));
        }
        double grammes = nombre * (unite.startsWith("k") ? KILO : unite.equals("cl") ? CENTILITRE : 1);
        return peser(nom, aliment, grammes);
    }

    private Optional<Aliment> reconnaitre(String nom, String cle, Optional<Courant> courant, Habitudes siennes) {
        if (cle.isEmpty()) return Optional.empty();
        return siennes.nommeExactement(cle)
                .or(() -> courant.flatMap(table::de))
                .or(() -> siennes.seulNomme(cle))
                .or(() -> table.seulNomme(cle))
                .filter(trouve -> !AlimentsCourants.ditSec(nom) || Cuisson.gonfle(AlimentDto.de(trouve)))
                .or(() -> table.seulNomme(AlimentsCourants.cleEntiere(nom)));
    }

    private Optional<Lue> peser(String nom, Aliment aliment, double grammes) {
        AlimentDto dto = AlimentDto.de(aliment);
        boolean convertie = AlimentsCourants.ditCuit(nom) && Cuisson.change(dto);
        double masse = convertie ? Cuisson.masseCrue(dto, grammes) : grammes;
        if (masse < 1 || masse > GRAMMES_MAX) return Optional.empty();
        LigneAnalyseeDto ligne = LigneAnalyseeDto.builder().nom(aliment.getNom()).aliment(dto).quantiteG(masse)
                .unite(UniteMenagere.G).quantite(masse).cuitG(convertie ? grammes : null).build();
        boolean dit = AlimentsCourants.ditCuit(nom) || AlimentsCourants.ditCru(nom);
        return Optional.of(new Lue(ligne, aliment, grammes, dit));
    }

    private static Optional<Lue> compter(String nom, Aliment aliment, double nombre, Double grammesLaPiece) {
        Double piece = aliment.getPortionG() == null ? grammesLaPiece : aliment.getPortionG();
        if (piece == null || nombre * piece > GRAMMES_MAX) return Optional.empty();
        UniteMenagere unite = aliment.getPortionG() != null
                ? UniteMenagere.PORTION
                : OEUFS.contains(AlimentsCourants.cle(nom)) ? UniteMenagere.PIECE : UniteMenagere.G;
        LigneAnalyseeDto ligne = LigneAnalyseeDto.builder().nom(aliment.getNom()).aliment(AlimentDto.de(aliment))
                .quantiteG(nombre * piece).unite(unite)
                .quantite(unite == UniteMenagere.G ? nombre * piece : nombre).build();
        return Optional.of(new Lue(ligne, aliment, nombre * piece, true));
    }

    private static Optional<Lue> mesurer(String nom, Aliment aliment, double nombre, double grammesParSoupe,
            boolean soupe) {
        double grammes = nombre * (soupe ? grammesParSoupe : grammesParSoupe / CAFE_PAR_SOUPE);
        if (grammes > GRAMMES_MAX) return Optional.empty();
        LigneAnalyseeDto ligne = LigneAnalyseeDto.builder().nom(aliment.getNom()).aliment(AlimentDto.de(aliment))
                .quantiteG(grammes).unite(soupe ? UniteMenagere.CAS : UniteMenagere.CAC).quantite(nombre).build();
        return Optional.of(new Lue(ligne, aliment, grammes, true));
    }

    private Optional<Lue> commeDHabitude(String nom, Habitudes siennes) {
        String cle = AlimentsCourants.cle(nom);
        return reconnaitre(nom, cle, AlimentsCourants.nomme(cle), siennes)
                .flatMap(siennes::derniereFois)
                .map(fois -> new Lue(reprise(fois).toBuilder().quantiteEstimee(true).build(), fois.getAliment(),
                        fois.getQuantiteG(), true));
    }

    private static QuestionRepasDto cruOuCuit(List<Lue> lues, Habitudes siennes, boolean anglais) {
        int ligne = -1;
        double enjeu = ECART_QUI_COMPTE_KCAL;
        for (int i = 0; i < lues.size(); i++) {
            Lue lue = lues.get(i);
            double ecart = lue.ecartSiCuit();
            if (ecart < enjeu || lue.etatDit() || dansSesHabitudes(lue, siennes)) continue;
            ligne = i;
            enjeu = ecart;
        }
        if (ligne < 0) return null;
        Lue lue = lues.get(ligne);
        String nom = lue.aliment().getNom().split(",")[0].toLowerCase();
        String poids = Math.round(lue.grammes()) + " g";
        double siCuit = Cuisson.masseCrue(lue.ligne().aliment(), lue.grammes());
        return anglais
                ? new QuestionRepasDto("Is " + poids + " the weight before cooking or once cooked? (" + nom + ")",
                        List.of(ReponseRepasDto.sansEffet("Before cooking"),
                                ReponseRepasDto.peser("Once cooked", ligne, siCuit, lue.grammes())))
                : new QuestionRepasDto(
                        poids + (VOYELLE.matcher(nom).find() ? " d'" : " de ") + nom + " : pesés crus ou cuits ?",
                        List.of(ReponseRepasDto.sansEffet("Crus"),
                                ReponseRepasDto.peser("Cuits", ligne, siCuit, lue.grammes())));
    }

    private static boolean dansSesHabitudes(Lue lue, Habitudes siennes) {
        return siennes.derniereFois(lue.aliment()).map(Consommation::getQuantiteG)
                .filter(habituelle -> lue.grammes() < habituelle * 1.6 && lue.grammes() > habituelle * 0.6).isPresent();
    }

    private static double nombre(String dit) {
        if (dit.contains(" demi")) return 0.5;
        Double enLettres = EN_LETTRES.get(dit);
        return enLettres == null ? Double.parseDouble(dit) : enLettres;
    }

    private static String simplifier(String texte) {
        String lignes = texte.strip().toLowerCase().replaceAll("\\bc\\.\\s*([aà])\\.?\\s*([sc])", "c a $2")
                .replaceAll("(\\d)[,.](\\d)", "$1#$2").replace("1/2", "0#5");
        return normaliserEnGardant(lignes).replace("#", ".")
                .replaceAll("\\bc(uill?eres?|uill?)? a s(oupe)?\\b", "cas")
                .replaceAll("\\bc(uill?eres?|uill?)? a c(afe)?\\b", "cac")
                .replaceAll("\\b(tablespoons?|tbsps?)\\b", "tbsp").replaceAll("\\b(teaspoons?|tsps?)\\b", "tsp");
    }

    private static String normaliserEnGardant(String texte) {
        StringBuilder propre = new StringBuilder();
        Matcher separateurs = Pattern.compile("[^,;+&\\n#.]+|[,;+&\\n#.]").matcher(texte);
        while (separateurs.find()) {
            String morceau = separateurs.group();
            propre.append(morceau.length() == 1 && ",;+&\n#.".contains(morceau) ? morceau : espacer(morceau));
        }
        return propre.toString().strip();
    }

    private static String espacer(String morceau) {
        return (morceau.startsWith(" ") ? " " : "") + normaliser(morceau) + (morceau.endsWith(" ") ? " " : "");
    }

    private record Lue(LigneAnalyseeDto ligne, Aliment aliment, double grammes, boolean etatDit) {

        double ecartSiCuit() {
            AlimentDto dto = ligne.aliment();
            if (!Cuisson.gonfle(dto)) return 0;
            return (grammes - Cuisson.masseCrue(dto, grammes)) * dto.kcal() / 100;
        }
    }
}
