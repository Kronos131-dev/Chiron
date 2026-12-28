package com.kronos.chiron.nutrition.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import com.kronos.chiron.nutrition.model.Aliment;
import com.kronos.chiron.nutrition.model.Consommation;
import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.model.Nutriment;
import com.kronos.chiron.nutrition.model.Recette;
import com.kronos.chiron.nutrition.model.RepasPrevu;
import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.ConsommationDto;
import com.kronos.chiron.nutrition.dto.CopieRequest;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.LigneRequest;
import com.kronos.chiron.nutrition.dto.LigneRetireeDto;
import com.kronos.chiron.nutrition.dto.MacrosDto;
import com.kronos.chiron.nutrition.dto.ModificationConsommationRequest;
import com.kronos.chiron.nutrition.dto.NoterPrevusRequest;
import com.kronos.chiron.nutrition.dto.NutrimentDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuDto;
import com.kronos.chiron.nutrition.persistence.ConsommationRepository;
import com.kronos.chiron.nutrition.persistence.RecetteRepository;
import com.kronos.chiron.nutrition.persistence.RepasPrevuRepository;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import com.kronos.chiron.nutrition.service.SemaineTypeService;
import com.kronos.chiron.utilisateur.model.Sexe;
import java.time.Clock;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.function.Function;
import java.util.function.Predicate;
import java.util.stream.Collectors;
import java.util.stream.IntStream;

@Service
@RequiredArgsConstructor
public class JournalAlimentaireServiceImpl implements JournalAlimentaireService {

    private static final int PERIODE_MAX_JOURS = 400;
    private static final int RATTRAPAGE_MAX_JOURS = 7;

    private final ConsommationRepository consommations;
    private final RecetteRepository recettes;
    private final RepasPrevuRepository repasPrevus;
    private final UtilisateurRepository utilisateurRepository;
    private final AlimentService aliments;
    private final SemaineTypeService semaineType;
    private final ObjectifNutritionService objectifs;
    private final Clock clock;

    @Transactional(readOnly = true)
    @Override
    public JourneeDto journee(String username, LocalDate jour) {
        return journee(utilisateur(username), jour);
    }

    // WHY: le réseau d'un téléphone en salle coupe après l'envoi et avant la réponse. Le client
    // renvoie alors la même demande avec la même clé : la retrouver évite de compter le repas deux fois.
    @Transactional
    @Override
    public AjoutDto ajouter(String username, AjoutRepasRequest demande) {
        Utilisateur u = utilisateur(username);
        List<Consommation> deja = dejaAjoutees(u, demande.cle());
        if (!deja.isEmpty()) return resultat(u, demande.jour(), deja);
        List<Consommation> nouvelles = aAjouter(u, demande);
        if (demande.avec() != null) rejoindre(u, demande.avec(), nouvelles);
        return enregistrer(u, demande.jour(), demande.cle(), nouvelles);
    }

    @Transactional(readOnly = true)
    @Override
    public Optional<AjoutDto> dejaAjoute(String username, LocalDate jour, String cle) {
        Utilisateur u = utilisateur(username);
        List<Consommation> deja = dejaAjoutees(u, cle);
        return deja.isEmpty() ? Optional.empty() : Optional.of(resultat(u, jour, deja));
    }

    @Transactional(readOnly = true)
    @Override
    public Optional<AjoutDto> dejaAjoute(String username, String cle) {
        Utilisateur u = utilisateur(username);
        List<Consommation> deja = dejaAjoutees(u, cle);
        return deja.isEmpty() ? Optional.empty() : Optional.of(resultat(u, deja.getFirst().getJour(), deja));
    }

    @Transactional
    @Override
    public AjoutDto remplacer(String username, List<Long> ids, AjoutRepasRequest demande) {
        Utilisateur u = utilisateur(username);
        List<Consommation> deja = dejaAjoutees(u, demande.cle());
        if (!deja.isEmpty()) return resultat(u, demande.jour(), deja);
        List<Consommation> remplacees = consommations.findByUtilisateurIdAndIdIn(u.getId(), ids);
        if (remplacees.isEmpty() || remplacees.size() != Set.copyOf(ids).size()) {
            throw conflict("Ce repas a changé depuis. Relis-le avant de le corriger.");
        }
        List<Consommation> nouvelles = aAjouter(u, demande);
        if (remplacees.stream().map(Consommation::getLot).distinct().count() == 1) {
            reprendreLeRepas(remplacees.getFirst(), nouvelles);
        }
        consommations.deleteAll(remplacees);
        consommations.flush();
        return enregistrer(u, demande.jour(), demande.cle(), nouvelles);
    }

    @Transactional
    @Override
    public AjoutDto copier(String username, CopieRequest demande) {
        Utilisateur u = utilisateur(username);
        List<Consommation> deja = dejaAjoutees(u, demande.cle());
        if (!deja.isEmpty()) return resultat(u, demande.vers(), deja);
        Map<String, String> lots = new HashMap<>();
        List<Consommation> copies = consommations.duJour(u.getId(), demande.de()).stream()
                .filter(c -> demande.moment() == null || c.getMoment() == demande.moment())
                .map(c -> Consommation.builder().moment(c.getMoment()).aliment(c.getAliment())
                        .quantiteG(c.getQuantiteG()).unite(c.getUnite()).quantite(c.getQuantite())
                        .lot(c.getLot() == null ? null : lots.computeIfAbsent(c.getLot(), l -> nouveauLot()))
                        .lotNom(c.getLotNom()).build())
                .toList();
        if (copies.isEmpty()) throw notFound("Rien à reprendre ce jour-là");
        return enregistrer(u, demande.vers(), demande.cle(), copies);
    }

    @Transactional
    @Override
    public AjoutDto noterLesPrevus(String username, LocalDate jour, NoterPrevusRequest demande) {
        Utilisateur u = utilisateur(username);
        List<Consommation> deja = dejaAjoutees(u, demande.cle());
        if (!deja.isEmpty()) return resultat(u, jour, deja);
        Set<Long> manges = prevusManges(consommations.duJour(u.getId(), jour));
        List<Consommation> prevues = prevues(u, jour, p -> demande.repasPrevuIds().contains(p.getId())
                && !manges.contains(p.getId()));
        if (prevues.isEmpty()) throw conflict("Ces repas sont déjà notés, ou ont quitté ton planning");
        return enregistrer(u, jour, demande.cle(), prevues);
    }

    // WHY: la date du dernier jour repris distingue une journée jamais traitée d'une journée que l'athlète a
    // vidée exprès après coup. Sans elle, chaque redémarrage du serveur y remettrait le planning.
    @Transactional
    @Override
    public long reprendreLePlanning(String username, LocalDate jusquAu) {
        Utilisateur u = utilisateur(username);
        LocalDate debut = premierJourAReprendre(u.getPlanningReprisLe(), jusquAu);
        if (debut.isAfter(jusquAu)) return 0;
        u.setPlanningReprisLe(jusquAu);
        return debut.datesUntil(jusquAu.plusDays(1)).filter(jour -> noterCeQuiEtaitPrevu(u, jour)).count();
    }

    @Transactional
    @Override
    public JourneeDto modifier(String username, Long id, ModificationConsommationRequest demande) {
        Utilisateur u = utilisateur(username);
        Consommation c = consommations.findByUtilisateurIdAndIdIn(u.getId(), List.of(id)).stream().findFirst()
                .orElseThrow(() -> notFound("aliment consommé", id));
        LigneRequest ligne = demande.ligne();
        if (c.vientDuPlanning()) c.setCle(null);
        c.setMoment(demande.moment());
        c.setAliment(aliments.charger(u.getId(), List.of(ligne.alimentId())).get(ligne.alimentId()));
        c.setQuantiteG(ligne.quantiteG());
        c.setUnite(ligne.uniteOuGrammes());
        c.setQuantite(ligne.quantiteSaisie());
        consommations.flush();
        return journee(u, c.getJour());
    }

    @Transactional
    @Override
    public JourneeDto supprimer(String username, LocalDate jour, List<Long> ids) {
        Utilisateur u = utilisateur(username);
        consommations.deleteAll(consommations.findByUtilisateurIdAndIdIn(u.getId(), ids));
        consommations.flush();
        return journee(u, jour);
    }

    @Transactional
    @Override
    public JourneeDto remettre(String username, LocalDate jour, List<LigneRetireeDto> retirees) {
        Utilisateur u = utilisateur(username);
        Map<Long, Aliment> parId = aliments.charger(u.getId(),
                retirees.stream().map(LigneRetireeDto::alimentId).distinct().toList());
        List<Consommation> lignes = retirees.stream()
                .map(l -> Consommation.builder().moment(l.moment()).aliment(parId.get(l.alimentId()))
                        .quantiteG(l.quantiteG()).unite(l.unite()).quantite(l.quantite()).lot(l.lot())
                        .lotNom(l.lotNom()).repasPrevuId(l.repasPrevuId()).build())
                .toList();
        return enregistrer(u, jour, UUID.randomUUID().toString(), lignes).journee();
    }

    @Transactional(readOnly = true)
    @Override
    public List<BilanDuJourDto> bilans(String username, LocalDate debut, LocalDate fin) {
        if (fin.isBefore(debut) || debut.plusDays(PERIODE_MAX_JOURS).isBefore(fin)) {
            throw badRequest("Cette période n'est pas valable");
        }
        Utilisateur u = utilisateur(username);
        Function<LocalDate, MacrosDto> cibles = objectifs.cibles(u);
        Map<LocalDate, MacrosDto> totaux = consommations.totauxParJour(u.getId(), debut, fin).stream()
                .collect(Collectors.toMap(t -> t.getJour(), t -> new MacrosDto(t.getKcal(), t.getProteines(),
                        t.getGlucides(), t.getLipides(), t.getFibres()).arrondis()));
        return debut.datesUntil(fin.plusDays(1))
                .map(jour -> new BilanDuJourDto(jour, totaux.get(jour), cibles.apply(jour)))
                .toList();
    }

    // WHY: un produit de marque ne renseigne presque jamais ses vitamines. Le total seul ferait croire
    // à une carence, donc chaque nutriment porte la part des calories du jour qui le documente.
    @Transactional(readOnly = true)
    @Override
    public List<NutrimentDto> micronutriments(String username, LocalDate jour) {
        Utilisateur u = utilisateur(username);
        List<Consommation> prises = consommations.duJour(u.getId(), jour);
        double kcal = prises.stream().mapToDouble(c -> MacrosDto.de(c.getAliment(), c.getQuantiteG()).kcal()).sum();
        return Arrays.stream(Nutriment.values()).map(nutriment -> {
            double apport = 0;
            double documentees = 0;
            for (Consommation c : prises) {
                Double pour100 = nutriment.lire(c.getAliment().getMicronutriments());
                if (pour100 == null) continue;
                apport += pour100 * c.getQuantiteG() / 100;
                documentees += MacrosDto.de(c.getAliment(), c.getQuantiteG()).kcal();
            }
            double reference = u.getSexe() == Sexe.FEMME
                    ? nutriment.getReferenceFemme()
                    : nutriment.getReferenceHomme();
            return new NutrimentDto(nutriment, nutriment.getFamille(), nutriment.getUnite(),
                    Math.round(apport * 100) / 100.0, reference, kcal > 0 ? documentees / kcal : 0);
        }).toList();
    }

    private static LocalDate premierJourAReprendre(LocalDate dernierRepris, LocalDate jusquAu) {
        if (dernierRepris == null) return jusquAu;
        LocalDate suivant = dernierRepris.plusDays(1);
        LocalDate auPlusTot = jusquAu.minusDays(RATTRAPAGE_MAX_JOURS - 1L);
        return suivant.isBefore(auPlusTot) ? auPlusTot : suivant;
    }

    // WHY: un seul aliment noté suffit à dire que l'athlète a tenu son journal ce jour-là. Compléter avec
    // le planning compterait deux fois un repas mangé autrement que prévu.
    private boolean noterCeQuiEtaitPrevu(Utilisateur u, LocalDate jour) {
        if (!consommations.duJour(u.getId(), jour).isEmpty()) return false;
        List<Consommation> prevues = prevues(u, jour, p -> true);
        if (prevues.isEmpty()) return false;
        enregistrer(u, jour, Consommation.cleDuPlanning(jour), prevues);
        return true;
    }

    private List<Consommation> prevues(Utilisateur u, LocalDate jour, Predicate<RepasPrevu> choisi) {
        return repasPrevus.deLUtilisateur(u.getId()).stream()
                .filter(p -> p.getJourSemaine() == jour.getDayOfWeek()).filter(choisi)
                .flatMap(p -> lignes(p, p.getMoment()).stream()).toList();
    }

    private void rejoindre(Utilisateur u, Long id, List<Consommation> nouvelles) {
        consommations.findByUtilisateurIdAndIdIn(u.getId(), List.of(id)).stream().findFirst().ifPresent(voisine -> {
            if (voisine.getLot() == null) voisine.setLot(nouveauLot());
            reprendreLeRepas(voisine, nouvelles);
        });
    }

    private static void reprendreLeRepas(Consommation ancienne, List<Consommation> nouvelles) {
        nouvelles.forEach(c -> {
            c.setRepasPrevuId(ancienne.getRepasPrevuId());
            if (ancienne.getLot() == null) return;
            c.setLot(ancienne.getLot());
            c.setLotNom(ancienne.getLotNom());
        });
    }

    private List<Consommation> aAjouter(Utilisateur u, AjoutRepasRequest demande) {
        if (demande.repasPrevuId() != null) {
            RepasPrevu prevu = repasPrevus.findByIdAndUtilisateurId(demande.repasPrevuId(), u.getId())
                    .orElseThrow(() -> notFound("repas prévu", demande.repasPrevuId()));
            return lignes(prevu, demande.moment());
        }
        if (demande.recetteId() != null) {
            Recette recette = recettes.findByIdAndUtilisateurId(demande.recetteId(), u.getId())
                    .orElseThrow(() -> notFound("recette", demande.recetteId()));
            return recette(recette, demande.moment(), demande.portions() == null ? 1 : demande.portions());
        }
        List<LigneRequest> lignes = demande.lignes() == null ? List.of() : demande.lignes();
        if (lignes.isEmpty()) throw badRequest("Il n'y a rien à ajouter");
        Map<Long, Aliment> parId = aliments.charger(u.getId(),
                lignes.stream().map(LigneRequest::alimentId).distinct().toList());
        String lot = lignes.size() > 1 ? nouveauLot() : null;
        return lignes.stream()
                .map(l -> Consommation.builder().moment(demande.moment()).aliment(parId.get(l.alimentId()))
                        .quantiteG(l.quantiteG()).unite(l.uniteOuGrammes()).quantite(l.quantiteSaisie()).lot(lot)
                        .build())
                .toList();
    }

    private List<Consommation> lignes(RepasPrevu prevu, MomentRepas moment) {
        List<Consommation> lignes = prevu.getRecette() != null
                ? recette(prevu.getRecette(), moment, prevu.getQuantite())
                : List.of(Consommation.builder().moment(moment).aliment(prevu.getAliment())
                        .quantiteG(prevu.getQuantiteG()).unite(prevu.getUnite()).quantite(prevu.getQuantite())
                        .build());
        lignes.forEach(c -> c.setRepasPrevuId(prevu.getId()));
        return lignes;
    }

    private List<Consommation> recette(Recette recette, MomentRepas moment, double portions) {
        double part = portions / recette.getPortions();
        String lot = nouveauLot();
        return recette.getIngredients().stream()
                .map(i -> Consommation.builder().moment(moment).aliment(i.getAliment())
                        .quantiteG(i.getQuantiteG() * part).unite(i.getUnite()).quantite(i.getQuantite() * part)
                        .lot(lot).lotNom(recette.getNom()).build())
                .toList();
    }

    private AjoutDto enregistrer(Utilisateur u, LocalDate jour, String cle, List<Consommation> lignes) {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        IntStream.range(0, lignes.size()).forEach(i -> {
            Consommation c = lignes.get(i);
            c.setUtilisateur(u);
            c.setJour(jour);
            c.setCle(cle + ":" + i);
            c.setCreeLe(maintenant);
        });
        return resultat(u, jour, consommations.saveAllAndFlush(lignes));
    }

    private List<Consommation> dejaAjoutees(Utilisateur u, String cle) {
        List<Consommation> deja = new ArrayList<>();
        for (int i = 0;; i++) {
            List<Consommation> suivante = consommations.findByUtilisateurIdAndCleIn(u.getId(), List.of(cle + ":" + i));
            if (suivante.isEmpty()) return deja;
            deja.addAll(suivante);
        }
    }

    private AjoutDto resultat(Utilisateur u, LocalDate jour, List<Consommation> lignes) {
        return new AjoutDto(journee(u, jour), lignes.stream().map(Consommation::getId).toList());
    }

    private JourneeDto journee(Utilisateur u, LocalDate jour) {
        List<Consommation> prises = consommations.duJour(u.getId(), jour);
        MacrosDto total = prises.stream().map(c -> MacrosDto.de(c.getAliment(), c.getQuantiteG()))
                .reduce(MacrosDto.AUCUN, MacrosDto::plus).arrondis();
        return new JourneeDto(jour, objectifs.cibles(u).apply(jour), total,
                prises.stream().map(ConsommationDto::de).toList(), prevus(u, jour, prises));
    }

    private List<RepasPrevuDto> prevus(Utilisateur u, LocalDate jour, List<Consommation> prises) {
        Set<Long> manges = prevusManges(prises);
        return semaineType.duJour(u.getId(), jour.getDayOfWeek()).stream()
                .filter(p -> !manges.contains(p.id())).toList();
    }

    private static Set<Long> prevusManges(List<Consommation> prises) {
        return prises.stream().map(Consommation::getRepasPrevuId).filter(Objects::nonNull)
                .collect(Collectors.toSet());
    }

    private String nouveauLot() {
        return UUID.randomUUID().toString();
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurRepository.findByUsername(username)
                .orElseThrow(() -> notFound("Utilisateur introuvable : " + username));
    }
}
