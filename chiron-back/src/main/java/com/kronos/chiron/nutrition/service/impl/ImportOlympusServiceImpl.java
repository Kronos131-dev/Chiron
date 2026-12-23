package com.kronos.chiron.nutrition.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;
import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.ButNutrition;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.NiveauActivite;
import com.kronos.chiron.nutrition.model.ObjectifNutrition;
import com.kronos.chiron.nutrition.model.Pesee;
import com.kronos.chiron.nutrition.model.Recette;
import com.kronos.chiron.nutrition.model.RecetteIngredient;
import com.kronos.chiron.nutrition.model.RepasPrevu;
import com.kronos.chiron.nutrition.model.SourceAliment;
import com.kronos.chiron.nutrition.model.UniteMenagere;
import com.kronos.chiron.nutrition.dto.ImportOlympusDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.persistence.AlimentRepository;
import com.kronos.chiron.nutrition.persistence.ConsommationRepository;
import com.kronos.chiron.nutrition.persistence.ObjectifNutritionRepository;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao;
import com.kronos.chiron.nutrition.persistence.PeseeRepository;
import com.kronos.chiron.nutrition.persistence.RecetteRepository;
import com.kronos.chiron.nutrition.persistence.RepasPrevuRepository;
import com.kronos.chiron.nutrition.service.CalculObjectif;
import com.kronos.chiron.nutrition.service.ImportOlympusService;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.AlimentOlympus;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Compte;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Ingredient;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Mesure;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Prevu;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Prise;
import com.kronos.chiron.nutrition.persistence.OlympusNutritionDao.Quantite;
import com.kronos.chiron.utilisateur.model.Sexe;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.DataAccessException;
import org.springframework.security.crypto.password.PasswordEncoder;
import java.nio.charset.StandardCharsets;
import java.time.Clock;
import java.time.DayOfWeek;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
@Slf4j
public class ImportOlympusServiceImpl implements ImportOlympusService {

    private static final String PREFIXE = "olympus:";
    private static final double ECART_ACCEPTE = 0.05;

    private final OlympusNutritionDao olympus;
    private final UtilisateurRepository utilisateurRepository;
    private final AlimentRepository aliments;
    private final ConsommationRepository consommations;
    private final RecetteRepository recettes;
    private final RepasPrevuRepository repasPrevus;
    private final ObjectifNutritionRepository objectifs;
    private final PeseeRepository pesees;
    private final PasswordEncoder passwordEncoder;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public ImportOlympusDto etat(String username) {
        return dto(utilisateur(username));
    }

    @Transactional
    @Override
    public ImportOlympusDto importer(String username) {
        Utilisateur u = utilisateur(username);
        if (u.getOlympusUsername() == null) throw notFound("Aucune donnée Olympus n'est rattachée à ce compte");
        return reprendre(u, compte(u.getOlympusUsername()));
    }

    @Transactional
    @Override
    public ImportOlympusDto rattacherEtImporter(String username, String pseudo, String motDePasse) {
        Utilisateur u = utilisateur(username);
        Compte compte = compteOuNull(pseudo.trim());
        if (compte == null || !passwordEncoder.matches(motDePasse, compte.empreinte())) {
            throw badRequest("Ce pseudo et ce mot de passe Olympus ne correspondent pas");
        }
        u.setOlympusUsername(pseudo.trim());
        return reprendre(u, compte);
    }

    private ImportOlympusDto reprendre(Utilisateur u, Compte compte) {
        try {
            completerLeProfil(u, compte);
            List<Mesure> mesures = olympus.mesures(compte.id());
            importerLesPesees(u, mesures);
            importerLesObjectifs(u, compte, mesures);
            Map<Long, Aliment> connus = new HashMap<>();
            Map<Long, Recette> parRepas = importerLesRecettes(u, olympus.ingredients(compte.id()), connus);
            importerLaSemaine(u, olympus.prevus(compte.id()), parRepas, connus);
            int nouvelles = importerLesPrises(u, olympus.prises(compte.id()), connus);
            u.setNutritionImporteeLe(LocalDateTime.now(clock));
            utilisateurRepository.save(u);
            log.info("OLYMPUS_IMPORTE utilisateur={} prises={}", u.getId(), nouvelles);
            return dto(u);
        } catch (DataAccessException e) {
            throw serviceUnavailable("Les données Olympus ne sont pas joignables pour l'instant", e);
        }
    }

    private void completerLeProfil(Utilisateur u, Compte compte) {
        if (u.getDateNaissance() == null) u.setDateNaissance(compte.naissance());
        if (u.getTailleCm() == null) u.setTailleCm(compte.tailleCm());
        if (u.getSexe() == null) u.setSexe("FEMALE".equals(compte.genre()) ? Sexe.FEMME : Sexe.HOMME);
    }

    private void importerLesPesees(Utilisateur u, List<Mesure> mesures) {
        for (Mesure m : mesures) {
            if (m.poids() <= 0 || pesees.findByUtilisateurIdAndJour(u.getId(), m.jour()).isPresent()) continue;
            pesees.save(Pesee.builder().utilisateur(u).jour(m.jour()).poidsKg(m.poids()).build());
        }
        if (u.getPoidsCorps() == null && !mesures.isEmpty()) u.setPoidsCorps(mesures.getLast().poids());
    }

    private void importerLesObjectifs(Utilisateur u, Compte compte, List<Mesure> mesures) {
        if (!objectifs.findByUtilisateurIdOrderByDepuisAsc(u.getId()).isEmpty()) return;
        NiveauActivite activite = switch (compte.activite()) {
            case "SEDENTARY" -> NiveauActivite.SEDENTAIRE;
            case "MODERATE" -> NiveauActivite.MODERE;
            case "INTENSE" -> NiveauActivite.INTENSE;
            default -> NiveauActivite.LEGER;
        };
        ButNutrition but = switch (compte.but()) {
            case "LOSE_WEIGHT" -> ButNutrition.PERTE;
            case "GAIN_MUSCLE" -> ButNutrition.PRISE;
            default -> ButNutrition.MAINTIEN;
        };
        MacrosDto actuel = compte.automatique() || compte.kcal() == null
                ? CalculObjectif.calculer(u, activite, but, LocalDate.now(clock))
                : new MacrosDto(compte.kcal(), zero(compte.proteines()), zero(compte.glucides()),
                        zero(compte.lipides()));
        if (actuel == null || actuel.kcal() <= 0) return;
        LocalDate aujourdhui = LocalDate.now(clock);
        double precedent = 0;
        for (Mesure m : mesures) {
            if (m.objectif() <= 0 || m.objectif() == precedent || !m.jour().isBefore(aujourdhui)) continue;
            precedent = m.objectif();
            objectif(u, m.jour(), activite, but, false, actuel.fois(m.objectif() / actuel.kcal()).arrondis());
        }
        objectif(u, aujourdhui, activite, but, compte.automatique(), actuel);
    }

    private void objectif(Utilisateur u, LocalDate depuis, NiveauActivite activite, ButNutrition but,
            boolean automatique, MacrosDto m) {
        objectifs.save(ObjectifNutrition.builder().utilisateur(u).depuis(depuis).activite(activite).but(but)
                .automatique(automatique).kcal(m.kcal()).proteines(m.proteines()).glucides(m.glucides())
                .lipides(m.lipides()).build());
    }

    private Map<Long, Recette> importerLesRecettes(Utilisateur u, List<Ingredient> ingredients,
            Map<Long, Aliment> connus) {
        Map<Long, Recette> parRepas = new HashMap<>();
        ingredients.stream().collect(Collectors.groupingBy(Ingredient::repasId)).forEach((repasId, contenu) -> {
            String cle = PREFIXE + repasId;
            parRepas.put(repasId, recettes.findByUtilisateurIdAndCle(u.getId(), cle).orElseGet(() -> {
                Recette recette = Recette.builder().utilisateur(u).nom(contenu.getFirst().repas()).cle(cle).build();
                for (Ingredient i : contenu) {
                    recette.getIngredients().add(RecetteIngredient.builder().recette(recette)
                            .position(recette.getIngredients().size()).aliment(aliment(u, i.aliment(), connus))
                            .quantiteG(i.quantite().grammes()).unite(unite(i.quantite()))
                            .quantite(saisie(i.quantite())).build());
                }
                return recettes.save(recette);
            }));
        });
        return parRepas;
    }

    private void importerLaSemaine(Utilisateur u, List<Prevu> prevus, Map<Long, Recette> parRepas,
            Map<Long, Aliment> connus) {
        for (Prevu p : prevus) {
            Recette recette = p.repasId() == null ? null : parRepas.get(p.repasId());
            boolean alimentSeul = p.aliment() != null && p.grammes() != null;
            if (recette == null && !alimentSeul) continue;
            for (DayOfWeek jour : jours(p)) {
                String cle = PREFIXE + p.id() + ":" + jour;
                if (repasPrevus.existsByUtilisateurIdAndCle(u.getId(), cle)) continue;
                repasPrevus.save(RepasPrevu.builder().utilisateur(u).jourSemaine(jour).cle(cle)
                        .moment(p.heure() == null ? MomentRepas.DEJEUNER : MomentRepas.a(p.heure()))
                        .recette(recette).aliment(recette == null ? aliment(u, p.aliment(), connus) : null)
                        .quantiteG(recette == null ? p.grammes() : null)
                        .unite(recette == null ? UniteMenagere.G : UniteMenagere.PORTION)
                        .quantite(recette == null ? p.grammes() : 1).build());
            }
        }
    }

    // WHY: « un jour sur deux » n'a pas d'équivalent dans une semaine type, il n'est pas repris.
    private List<DayOfWeek> jours(Prevu p) {
        if (p.jour() != null) return List.of(DayOfWeek.valueOf(p.jour()));
        return switch (p.recurrence()) {
            case "DAILY", "WEEKLY" -> List.of(DayOfWeek.values());
            case "SPECIFIC_WEEKDAYS" -> p.jours() == null || p.jours().isBlank()
                    ? List.of()
                    : Arrays.stream(p.jours().split(",")).map(String::trim).map(DayOfWeek::valueOf).toList();
            default -> List.of();
        };
    }

    private int importerLesPrises(Utilisateur u, List<Prise> prises, Map<Long, Aliment> connus) {
        Map<String, Prise> parCle = prises.stream().collect(Collectors.toMap(this::cle, p -> p));
        List<String> cles = List.copyOf(parCle.keySet());
        consommations.findByUtilisateurIdAndCleIn(u.getId(), cles).forEach(c -> parCle.remove(c.getCle()));
        parCle.forEach((cle, p) -> consommations.save(Consommation.builder().utilisateur(u).jour(p.jour())
                .moment(MomentRepas.a(p.heure().toLocalTime())).aliment(aliment(u, p.aliment(), connus))
                .quantiteG(p.quantite().grammes()).unite(unite(p.quantite())).quantite(saisie(p.quantite()))
                .lot(p.ingredientId() == null ? null : lot(p.entreeId())).lotNom(p.repas()).cle(cle)
                .creeLe(p.heure()).build()));
        return parCle.size();
    }

    private String cle(Prise p) {
        return PREFIXE + p.entreeId() + (p.ingredientId() == null ? "" : ":" + p.ingredientId());
    }

    private String lot(long entreeId) {
        return UUID.nameUUIDFromBytes((PREFIXE + entreeId).getBytes(StandardCharsets.UTF_8)).toString();
    }

    private Aliment aliment(Utilisateur u, AlimentOlympus lu, Map<Long, Aliment> connus) {
        Aliment connu = connus.get(lu.id());
        if (connu == null) {
            connu = retrouver(u, lu);
            connus.put(lu.id(), connu);
        }
        return connu;
    }

    private Aliment retrouver(Utilisateur u, AlimentOlympus lu) {
        if ("CIQUAL".equals(lu.source())) {
            Aliment ciqual = aliments.findFirstBySourceAndNomIgnoreCase(SourceAliment.CIQUAL, lu.nom()).orElse(null);
            if (ciqual != null && Math.abs(ciqual.getKcal() - lu.kcal()) <= ECART_ACCEPTE * lu.kcal()) return ciqual;
        }
        String code = PREFIXE + lu.id();
        SourceAliment source = "AI".equals(lu.source()) ? SourceAliment.ESTIMATION : SourceAliment.PERSONNEL;
        return aliments.findByProprietaireIdAndSourceAndCodeExterne(u.getId(), source, code)
                .orElseGet(() -> aliments.save(Aliment.builder().nom(lu.nom()).source(source).codeExterne(code)
                        .proprietaire(u).kcal(lu.kcal()).proteines(lu.proteines()).glucides(lu.glucides())
                        .lipides(lu.lipides()).build()));
    }

    private UniteMenagere unite(Quantite q) {
        if (q.unite() == null || q.saisie() == null) return UniteMenagere.G;
        return switch (q.unite()) {
            case "tsp" -> UniteMenagere.CAC;
            case "tbsp" -> UniteMenagere.CAS;
            case "piece" -> UniteMenagere.PIECE;
            default -> UniteMenagere.G;
        };
    }

    private double saisie(Quantite q) {
        return unite(q) == UniteMenagere.G ? q.grammes() : q.saisie();
    }

    private double zero(Double valeur) {
        return valeur == null ? 0 : valeur;
    }

    private Compte compte(String pseudo) {
        Compte compte = compteOuNull(pseudo);
        if (compte == null) throw notFound("Ce compte Olympus n'existe plus");
        return compte;
    }

    private Compte compteOuNull(String pseudo) {
        try {
            return olympus.compte(pseudo).orElse(null);
        } catch (DataAccessException e) {
            throw serviceUnavailable("Les données Olympus ne sont pas joignables pour l'instant", e);
        }
    }

    private ImportOlympusDto dto(Utilisateur u) {
        return new ImportOlympusDto(u.getOlympusUsername() != null && u.getNutritionImporteeLe() == null,
                u.getOlympusUsername(), u.getNutritionImporteeLe());
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }
}
