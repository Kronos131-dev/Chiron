package com.kronos.chiron.nutrition.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.forbidden;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.recherche.Rapprochement.fautes;
import static com.kronos.chiron.core.recherche.Rapprochement.motsUtiles;
import static com.kronos.chiron.core.recherche.Rapprochement.normaliser;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.AlimentRecentDto;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import com.kronos.chiron.nutrition.persistence.ConsommationRepository;
import com.kronos.chiron.nutrition.client.OpenFoodFactsClient;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.RechercheAliments;
import org.springframework.data.domain.PageRequest;
import java.util.Collection;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Locale;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.function.Function;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class AlimentServiceImpl implements AlimentService {

    private static final int MEMOIRE = 400;
    private static final int NOMBRE_DE_RECENTS = 30;
    private static final int NOMBRE_DE_RESULTATS = 40;
    private static final double ECART_ENERGIE_ADMIS = 0.3;
    private static final String CODE_BARRES = "\\d{6,14}";

    private final AlimentRepository repository;
    private final ConsommationRepository consommations;
    private final UtilisateurRepository utilisateurRepository;
    private final RechercheAliments recherche;
    private final OpenFoodFactsClient openFoodFacts;

    @Transactional(readOnly = true)
    @Override
    public List<AlimentDto> chercher(String username, String q) {
        Utilisateur u = utilisateur(username);
        var familiers = dernieres(u).stream().map(c -> c.getAliment().getId()).collect(Collectors.toSet());
        return recherche.chercherMemeCuit(q, u.getId(), familiers, NOMBRE_DE_RESULTATS).stream().map(AlimentDto::de)
                .toList();
    }

    @Override
    public List<AlimentDto> chercherDesMarques(String q) {
        if (q == null || q.isBlank()) return List.of();
        return openFoodFacts.parNom(q.trim()).stream().map(this::partager).map(AlimentDto::de).toList();
    }

    // WHY: la recherche d'Open Food Facts rend d'abord les fiches populaires, pas les plus proches : « Snickers »
    // ramène aussi la glace. Tous les mots doivent s'y trouver, et l'énergie rester voisine de celle attendue.
    @Override
    public Optional<Aliment> produitDeMarque(String nom, double kcalAttendues) {
        List<String> cherches = motsUtiles(normaliser(nom));
        if (cherches.isEmpty() || kcalAttendues <= 0) return Optional.empty();
        return openFoodFacts.parNom(nom.strip()).stream()
                .filter(produit -> fautes(cherches, motsUtiles(normaliser(produit.getNom()))) == 0)
                .filter(produit -> ecartEnergie(produit, kcalAttendues) <= ECART_ENERGIE_ADMIS)
                .min(Comparator.comparingDouble(produit -> ecartEnergie(produit, kcalAttendues)))
                .map(this::partager);
    }

    private static double ecartEnergie(Aliment produit, double kcalAttendues) {
        return Math.abs(produit.getKcal() - kcalAttendues) / kcalAttendues;
    }

    @Override
    public AlimentDto parCodeBarres(String code) {
        if (!code.matches(CODE_BARRES)) throw badRequest("Ce code-barres n'est pas lisible");
        return repository.findBySourceAndCodeExterneAndProprietaireIsNull(SourceAliment.OPEN_FOOD_FACTS, code)
                .or(() -> openFoodFacts.parCodeBarres(code).map(this::partager))
                .map(AlimentDto::de)
                .orElseThrow(() -> notFound("Produit inconnu pour le code " + code));
    }

    @Transactional(readOnly = true)
    @Override
    public List<AlimentRecentDto> recents(String username, MomentRepas moment) {
        Map<String, Consommation> parAliment = new LinkedHashMap<>();
        dernieres(utilisateur(username)).stream()
                .sorted(Comparator.comparing(c -> c.getMoment() == moment ? 0 : 1))
                .filter(c -> !c.getAliment().isArchive())
                .forEach(c -> parAliment.putIfAbsent(c.getAliment().getNom().toLowerCase(Locale.ROOT), c));
        return parAliment.values().stream()
                .limit(NOMBRE_DE_RECENTS)
                .map(c -> new AlimentRecentDto(AlimentDto.de(c.getAliment()), c.getQuantiteG(), c.getUnite(),
                        c.getQuantite()))
                .toList();
    }

    @Transactional
    @Override
    public AlimentDto creer(String username, NouvelAlimentRequest demande) {
        Utilisateur u = utilisateur(username);
        SourceAliment source = demande.estime() ? SourceAliment.ESTIMATION : SourceAliment.PERSONNEL;
        return AlimentDto.de(repository
                .findByProprietaireIdAndSourceAndNomIgnoreCaseAndArchiveFalse(u.getId(), source, demande.nom().trim())
                .stream()
                .filter(connu -> memesValeurs(connu, demande))
                .findFirst()
                .orElseGet(() -> repository.save(Aliment.builder()
                        .nom(demande.nom().trim()).source(source).proprietaire(u)
                        .kcal(demande.kcal()).proteines(demande.proteines()).glucides(demande.glucides())
                        .lipides(demande.lipides()).fibres(demande.fibres()).portionG(demande.portionG()).build())));
    }

    private static boolean memesValeurs(Aliment connu, NouvelAlimentRequest demande) {
        return connu.getKcal() == demande.kcal() && connu.getProteines() == demande.proteines()
                && connu.getGlucides() == demande.glucides() && connu.getLipides() == demande.lipides()
                && Objects.equals(connu.getFibres(), demande.fibres())
                && Objects.equals(connu.getPortionG(), demande.portionG());
    }

    @Transactional
    @Override
    public void archiver(String username, Long id) {
        Aliment aliment = charger(utilisateur(username).getId(), List.of(id)).get(id);
        if (aliment.getProprietaire() == null) throw forbidden("Cet aliment est partagé par tous");
        aliment.setArchive(true);
    }

    @Transactional(readOnly = true)
    @Override
    public Map<Long, Aliment> charger(Long utilisateurId, Collection<Long> ids) {
        Map<Long, Aliment> trouves = repository.findAllById(ids).stream()
                .filter(a -> a.visiblePar(utilisateurId))
                .collect(Collectors.toMap(Aliment::getId, Function.identity()));
        ids.stream().filter(id -> !trouves.containsKey(id)).findFirst().ifPresent(id -> {
            throw notFound("aliment", id);
        });
        return trouves;
    }

    private Aliment partager(Aliment lu) {
        return repository.findBySourceAndCodeExterneAndProprietaireIsNull(lu.getSource(), lu.getCodeExterne())
                .orElseGet(() -> {
                    Aliment garde = repository.save(lu);
                    recherche.oublier();
                    return garde;
                });
    }

    private List<Consommation> dernieres(Utilisateur u) {
        return consommations.dernieres(u.getId(), PageRequest.of(0, MEMOIRE));
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }
}
