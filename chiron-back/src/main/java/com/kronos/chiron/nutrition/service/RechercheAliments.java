package com.kronos.chiron.nutrition.service;

import static com.kronos.chiron.core.recherche.Rapprochement.fautes;
import static com.kronos.chiron.core.recherche.Rapprochement.motsUtiles;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Comparator;
import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;
import java.util.stream.Stream;

@Component
@RequiredArgsConstructor
public class RechercheAliments {

    private static final Duration VALIDITE = Duration.ofMinutes(10);
    private static final double AUCUN = -1;
    private static final double TROUVE = 40;
    private static final double MEME_PREMIER_MOT = 40;
    private static final double NOM_IDENTIQUE = 60;
    private static final double BONUS_COUVERTURE = 20;
    private static final double BONUS_FAMILIER = 45;
    private static final double BONUS_COURANT = 15;
    private static final double MALUS_RARE = 12;
    private static final double MALUS_FAUTE = 25;
    private static final Set<String> COURANTS = Set.of("cuit", "cuite", "moyen", "dur", "filet", "viande");
    private static final Set<String> RARES = Set.of("bio", "etuve", "appertise", "deshydrate", "deshydratee",
            "poudre", "surgele", "surgelee");

    private static final Set<String> CUISSONS = Set.of("cuit", "cuite", "cuits", "cuites", "grille", "grillee",
            "grilles", "grillees", "bouilli", "bouillie", "bouillis", "bouillies", "roti", "rotie", "rotis", "roties",
            "poele", "poelee", "poeles", "poelees", "saute", "sautee", "sautes", "sautees", "vapeur", "four", "eau",
            "plat", "dur", "durs");

    private final AlimentRepository repository;
    private final Clock clock;

    private volatile Index partages;

    // WHY: la table ne pèse que du cru ou du sec. « riz blanc cuit » n'y ressemble à rien, alors que
    // « Riz blanc, cru » répond à la question dès qu'on oublie la cuisson.
    public List<Aliment> chercherMemeCuit(String q, Long utilisateurId, Set<Long> familiers, int limite) {
        List<Aliment> trouves = chercher(q, utilisateurId, familiers, limite);
        List<String> mots = motsUtiles(normaliser(q));
        if (!trouves.isEmpty() || mots.stream().noneMatch(CUISSONS::contains)) return trouves;
        String sansCuisson = mots.stream().filter(m -> !CUISSONS.contains(m)).collect(Collectors.joining(" "));
        return chercher(sansCuisson, utilisateurId, familiers, limite);
    }

    public List<Aliment> chercher(String q, Long utilisateurId, Set<Long> familiers, int limite) {
        String requete = normaliser(q);
        List<String> mots = motsUtiles(requete);
        if (mots.isEmpty()) return List.of();
        Stream<Entree> personnels = repository.findByProprietaireIdAndArchiveFalse(utilisateurId).stream()
                .map(Entree::de);
        List<Long> ids = Stream.concat(personnels, partages().stream())
                .map(e -> new Resultat(e, e.score(requete, mots, familiers)))
                .filter(r -> r.score() > AUCUN)
                .sorted(Comparator.comparingDouble(Resultat::score).reversed()
                        .thenComparing(r -> r.entree().texte().length()))
                .limit(limite)
                .map(r -> r.entree().id())
                .toList();
        return repository.findAllById(ids).stream()
                .sorted(Comparator.comparingInt(a -> ids.indexOf(a.getId())))
                .toList();
    }

    public void oublier() {
        partages = null;
    }

    private List<Entree> partages() {
        Index courant = partages;
        Instant maintenant = clock.instant();
        if (courant == null || courant.expire().isBefore(maintenant)) {
            courant = new Index(repository.findByProprietaireIsNullAndArchiveFalse().stream().map(Entree::de).toList(),
                    maintenant.plus(VALIDITE));
            partages = courant;
        }
        return courant.entrees();
    }

    private record Index(List<Entree> entrees, Instant expire) {
    }

    private record Resultat(Entree entree, double score) {
    }

    private record Entree(Long id, String texte, List<String> mots) {

        static Entree de(Aliment aliment) {
            String texte = normaliser(aliment.getNom());
            return new Entree(aliment.getId(), texte, motsUtiles(texte));
        }

        double score(String requete, List<String> cherches, Set<Long> familiers) {
            int fautes = fautes(cherches, mots);
            if (fautes < 0) return AUCUN;
            double score = TROUVE - MALUS_FAUTE * fautes
                    + BONUS_COUVERTURE * Math.min(1, (double) cherches.size() / mots.size());
            if (texte.equals(requete)) score += NOM_IDENTIQUE;
            if (fautes(List.of(cherches.getFirst()), mots.subList(0, 1)) == 0) score += MEME_PREMIER_MOT;
            if (familiers.contains(id)) score += BONUS_FAMILIER;
            if (mots.stream().anyMatch(COURANTS::contains)) score += BONUS_COURANT;
            if (mots.stream().anyMatch(m -> RARES.contains(m) && !cherches.contains(m))) score -= MALUS_RARE;
            return Math.max(0, score);
        }
    }
}
