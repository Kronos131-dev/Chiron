package com.kronos.chiron.exercice.service;

import static com.kronos.chiron.core.recherche.Rapprochement.fautes;
import static com.kronos.chiron.core.recherche.Rapprochement.motsUtiles;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

import com.kronos.chiron.exercice.model.ExerciceDefinition;
import com.kronos.chiron.exercice.model.MuscleGroup;
import com.kronos.chiron.exercice.model.NiveauDifficulte;
import com.kronos.chiron.exercice.model.TypeEquipement;
import com.kronos.chiron.exercice.persistence.ExerciceDefinitionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.stream.Stream;

@Component
@RequiredArgsConstructor
public class RechercheExercices {

    private static final Duration VALIDITE = Duration.ofMinutes(10);

    private static final double NOM_IDENTIQUE = 100;
    private static final double NOM_COMMENCE = 60;
    private static final double MOTS_REUNIS = 40;
    private static final double MOTS_EPARS = 15;
    private static final double BONUS_COUVERTURE = 20;
    private static final double BONUS_NOM_PRINCIPAL = 3;
    private static final double MALUS_FAUTE = 12;
    private static final double AUCUN = -1;

    private final ExerciceDefinitionRepository repository;
    private final Clock clock;

    private volatile Index index;

    public List<Long> chercher(String q, MuscleGroup muscle, TypeEquipement equipement, NiveauDifficulte difficulte) {
        String requete = normaliser(q);
        List<String> mots = motsUtiles(requete);
        return index().entrees().stream()
                .filter(e -> muscle == null || e.muscle() == muscle)
                .filter(e -> equipement == null || e.equipement() == equipement)
                .filter(e -> difficulte == null || e.difficulte() == difficulte)
                .map(e -> new Resultat(e, mots.isEmpty() ? 0 : e.score(requete, mots)))
                .filter(r -> r.score() > AUCUN)
                .sorted(Comparator.comparingDouble(Resultat::classement).reversed()
                        .thenComparing(r -> r.entree().nom()))
                .map(r -> r.entree().id())
                .toList();
    }

    private Index index() {
        Index courant = index;
        Instant maintenant = clock.instant();
        if (courant == null || courant.expire().isBefore(maintenant)) {
            courant = new Index(repository.findAll().stream().map(Entree::de).toList(), maintenant.plus(VALIDITE));
            index = courant;
        }
        return courant;
    }

    private record Index(List<Entree> entrees, Instant expire) {
    }

    private record Resultat(Entree entree, double score) {
        double classement() {
            return score + Math.log1p(entree.usage());
        }
    }

    private record Forme(String texte, List<String> mots, boolean principale) {

        double score(String requete, List<String> cherches) {
            if (texte.equals(requete) || mots.equals(cherches)) return NOM_IDENTIQUE + bonus();
            int fautes = fautes(cherches, mots);
            if (fautes < 0) return AUCUN;
            double base = texte.startsWith(requete) ? NOM_COMMENCE : MOTS_REUNIS;
            double couverture = BONUS_COUVERTURE * Math.min(1, (double) cherches.size() / mots.size());
            return base + couverture + bonus() - MALUS_FAUTE * fautes;
        }

        private double bonus() {
            return principale ? BONUS_NOM_PRINCIPAL : 0;
        }
    }

    private record Entree(Long id, String nom, List<Forme> formes, List<String> tousLesMots, MuscleGroup muscle,
            TypeEquipement equipement, NiveauDifficulte difficulte, long usage) {

        static Entree de(ExerciceDefinition e) {
            List<Forme> formes = Stream.concat(
                    Stream.of(e.getNomFr(), e.getNomEn()).filter(Objects::nonNull).map(n -> forme(n, true)),
                    e.getAlias().stream().map(a -> forme(a, false))).toList();
            List<String> tousLesMots = formes.stream().flatMap(f -> f.mots().stream()).distinct().toList();
            return new Entree(e.getId(), e.nomAffiche(), formes, tousLesMots, e.getMusclePrincipal(),
                    e.getTypeEquipement(), e.getDifficulte(), e.getUsageCount() != null ? e.getUsageCount() : 0);
        }

        private static Forme forme(String nom, boolean principale) {
            String texte = normaliser(nom);
            return new Forme(texte, motsUtiles(texte), principale);
        }

        double score(String requete, List<String> cherches) {
            double meilleur = formes.stream().mapToDouble(f -> f.score(requete, cherches)).max().orElse(AUCUN);
            if (meilleur > AUCUN) return meilleur;
            int fautes = fautes(cherches, tousLesMots);
            return fautes < 0 ? AUCUN : Math.max(0, MOTS_EPARS - MALUS_FAUTE * fautes);
        }
    }
}
