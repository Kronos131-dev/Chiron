package com.kronos.chiron.coach.tools;

import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.seance.dto.ActionSeanceDto;
import com.kronos.chiron.seance.dto.ExerciceTelephoneDto;
import com.kronos.chiron.seance.dto.SeanceTelephoneDto;
import com.kronos.chiron.seance.model.TypeActionSeance;
import com.kronos.chiron.seance.service.EcritureSeance;

import java.util.ArrayList;
import java.util.List;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

class TraductionSeance {

    private static final int SERIES_MAX = 20;
    private static final int REPS_MAX = 500;
    private static final double POIDS_MAX = 1000;
    private static final String SUPERSET = "SUPERSET";

    private final Bibliotheque.Choix choix;
    private final int deja;
    private final List<Place> places = new ArrayList<>();
    private final List<ActionSeanceDto> actions = new ArrayList<>();
    private final List<String> lignes = new ArrayList<>();

    TraductionSeance(SeanceTelephoneDto seance, Bibliotheque.Choix choix) {
        this.choix = choix;
        this.deja = seance.exercices().size();
        seance.exercices().stream().map(Place::de).forEach(places::add);
    }

    List<ActionSeanceDto> actions() {
        return actions;
    }

    List<String> lignes() {
        return lignes;
    }

    void ajouter(ChangementSeance c) {
        if (c == null || c.action() == null) throw badRequest("Chaque changement demande son action.");
        verifier(c);
        switch (c.action()) {
            case AJOUTER_EXERCICE -> ajouterLExercice(c, "Ajouté : ");
            case REMPLACER -> {
                Place ancien = retirer(c);
                ajouterLExercice(c, ancien.nom + " remplacé par ");
            }
            case RETIRER_EXERCICE -> lignes.add(retirer(c).nom + " retiré");
            case AJOUTER_SERIES -> ajouterDesSeries(c);
            case CORRIGER_SERIE -> corriger(c);
            case RETIRER_SERIE -> {
                Place vise = vise(c);
                verifierLeRang(vise, c.serie());
                noter(c, TypeActionSeance.RETIRER_SERIE, null, null);
                lignes.add(vise.nom + " : " + laSerie(c.serie()) + " retirée");
            }
            case LIER -> {
                Place vise = vise(c);
                Place autre = place(c.avec());
                if (vise == autre) throw badRequest("Un exercice ne s'enchaîne pas avec lui-même.");
                noter(c, TypeActionSeance.LIER, null, SUPERSET);
                lignes.add(vise.nom + " en superset avec " + autre.nom);
            }
            case DELIER -> {
                lignes.add(vise(c).nom + " séparé de son superset");
                noter(c, TypeActionSeance.DELIER, null, null);
            }
        }
    }

    private void ajouterLExercice(ChangementSeance c, String debut) {
        if (Ecrits.estVide(c.exercice())) throw badRequest("Précise le nom du nouvel exercice.");
        ExerciceDefinitionDto fiche = choix.exiger(c.exercice());
        String nom = Bibliotheque.nom(fiche);
        Place autre = c.avec() == null ? null : place(c.avec());
        noter(c, TypeActionSeance.AJOUTER_EXERCICE, fiche, autre == null ? null : SUPERSET);
        places.add(new Place(nom, SERIES_MAX, fiche.cardioType() != null || fiche.wodType() != null));
        String effort = effort(c);
        lignes.add(debut + nom + (effort.isEmpty() ? "" : " : " + effort)
                + (autre == null ? "" : ", en superset avec " + autre.nom));
    }

    private Place retirer(ChangementSeance c) {
        Place vise = vise(c);
        actions.add(new ActionSeanceDto(TypeActionSeance.RETIRER_EXERCICE, c.position(), null, null, null, "", null,
                null, null, null, false, false));
        vise.retire = true;
        return vise;
    }

    private void ajouterDesSeries(ChangementSeance c) {
        Place vise = viseAvecCharge(c);
        if (c.reps() == null) throw badRequest("Donne les répétitions des séries à ajouter.");
        noter(c, TypeActionSeance.AJOUTER_SERIES, null, null);
        vise.series += c.nombre() == null ? 1 : c.nombre();
        lignes.add(vise.nom + " : " + effort(c) + (Boolean.TRUE.equals(c.faite()) ? ", fait" : ", à faire"));
    }

    private void corriger(ChangementSeance c) {
        Place vise = viseAvecCharge(c);
        if (c.reps() == null && c.poids() == null) throw badRequest("Donne le poids ou les répétitions à corriger.");
        verifierLeRang(vise, c.serie());
        noter(c, TypeActionSeance.CORRIGER_SERIE, null, null);
        lignes.add(vise.nom + ", " + laSerie(c.serie()) + " : " + effort(c));
    }

    private void noter(ChangementSeance c, TypeActionSeance type, ExerciceDefinitionDto fiche, String lien) {
        actions.add(new ActionSeanceDto(type, type == TypeActionSeance.AJOUTER_EXERCICE ? null : c.position(),
                c.avec(), lien, fiche == null ? null : fiche.id(), fiche == null ? "" : Bibliotheque.nom(fiche),
                c.serie(), c.nombre(), c.poids(), c.reps(), Boolean.TRUE.equals(c.faite()), false));
    }

    private Place viseAvecCharge(ChangementSeance c) {
        Place vise = vise(c);
        if (vise.sansCharge) throw badRequest("« " + vise.nom + " » se remplit seulement dans l'application.");
        return vise;
    }

    // WHY: l'athlète avance pendant que l'assistant réfléchit. Le nom confirme que le numéro lu il y a une
    // minute désigne toujours le même exercice.
    private Place vise(ChangementSeance c) {
        Place place = place(c.position());
        if (c.position() > deja) return place;
        if (Ecrits.estVide(c.nomActuel())) throw badRequest("Donne nomActuel, le nom de l'exercice visé.");
        if (!normaliser(place.nom).equals(normaliser(c.nomActuel()))) {
            throw conflict("La position " + c.position() + " est « " + place.nom + " », pas « " + c.nomActuel().strip()
                    + " » : relis la séance avec lireSeanceEnCours. Rien n'a été changé.");
        }
        return place;
    }

    private Place place(Integer position) {
        if (position == null || position < 1 || position > places.size() || places.get(position - 1).retire) {
            throw badRequest("Aucun exercice à la position " + position + " : relis la séance avec lireSeanceEnCours.");
        }
        return places.get(position - 1);
    }

    private static void verifierLeRang(Place vise, Integer serie) {
        if (vise.series == 0 || serie != null && (serie < 1 || serie > vise.series)) {
            throw badRequest("« " + vise.nom + " » compte " + vise.series + " série(s).");
        }
    }

    private static void verifier(ChangementSeance c) {
        if (c.reps() != null && (c.reps() < 1 || c.reps() > REPS_MAX)) {
            throw badRequest("Nombre de répétitions impossible : " + c.reps() + ".");
        }
        if (c.poids() != null && (c.poids() < 0 || c.poids() > POIDS_MAX)) {
            throw badRequest("Poids impossible : " + c.poids() + " kg.");
        }
        if (c.nombre() != null && (c.nombre() < 1 || c.nombre() > SERIES_MAX)) {
            throw badRequest("Entre une et vingt séries par changement.");
        }
    }

    private static String laSerie(Integer rang) {
        return rang == null ? "dernière série" : "série " + rang;
    }

    private static String effort(ChangementSeance c) {
        String fois = c.nombre() == null || c.nombre() == 1 ? "" : c.nombre() + " × ";
        if (c.reps() != null) return fois + EcritureSeance.charge(c.reps(), c.poids() == null ? 0 : c.poids());
        String poids = c.poids() == null ? "" : EcritureSeance.nombre(c.poids()) + " kg";
        return c.nombre() == null ? poids : c.nombre() + " série(s)" + (poids.isEmpty() ? "" : " à " + poids);
    }

    private static final class Place {

        private final String nom;
        private final boolean sansCharge;
        private int series;
        private boolean retire;

        private Place(String nom, int series, boolean sansCharge) {
            this.nom = nom;
            this.series = series;
            this.sansCharge = sansCharge;
        }

        private static Place de(ExerciceTelephoneDto exercice) {
            return new Place(exercice.nom(), exercice.series().size(), exercice.sansCharge());
        }
    }
}
