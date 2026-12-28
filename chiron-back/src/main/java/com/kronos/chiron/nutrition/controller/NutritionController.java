package com.kronos.chiron.nutrition.controller;

import com.kronos.chiron.nutrition.model.MomentRepas;
import com.kronos.chiron.nutrition.dto.AjoutDto;
import com.kronos.chiron.nutrition.dto.AjoutRepasRequest;
import com.kronos.chiron.nutrition.dto.AlimentDto;
import com.kronos.chiron.nutrition.dto.AlimentRecentDto;
import com.kronos.chiron.nutrition.dto.BilanDuJourDto;
import com.kronos.chiron.nutrition.dto.CopieRequest;
import com.kronos.chiron.nutrition.dto.ImportOlympusDto;
import com.kronos.chiron.nutrition.dto.ImportOlympusRequest;
import com.kronos.chiron.nutrition.dto.JourneeDto;
import com.kronos.chiron.nutrition.dto.ModificationConsommationRequest;
import com.kronos.chiron.nutrition.dto.NoterPrevusRequest;
import com.kronos.chiron.nutrition.dto.NouvelAlimentRequest;
import com.kronos.chiron.nutrition.dto.NutrimentDto;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionDto;
import com.kronos.chiron.nutrition.dto.ObjectifNutritionRequest;
import com.kronos.chiron.nutrition.dto.PeseeDto;
import com.kronos.chiron.nutrition.dto.RecetteDto;
import com.kronos.chiron.nutrition.dto.RecetteRequest;
import com.kronos.chiron.nutrition.dto.RepasPrevuDto;
import com.kronos.chiron.nutrition.dto.RepasPrevuRequest;
import com.kronos.chiron.nutrition.dto.AnalyseRepasRequest;
import com.kronos.chiron.nutrition.dto.LigneAnalyseeDto;
import com.kronos.chiron.nutrition.dto.OracleRequest;
import com.kronos.chiron.nutrition.dto.RepasNoteDto;
import com.kronos.chiron.nutrition.service.AlimentService;
import com.kronos.chiron.nutrition.service.AnalyseRepasService;
import com.kronos.chiron.nutrition.service.OracleService;
import com.kronos.chiron.nutrition.service.ImportOlympusService;
import com.kronos.chiron.nutrition.service.JournalAlimentaireService;
import com.kronos.chiron.nutrition.service.ObjectifNutritionService;
import com.kronos.chiron.nutrition.service.PeseeService;
import com.kronos.chiron.nutrition.service.RecetteService;
import com.kronos.chiron.nutrition.service.SemaineTypeService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/nutrition")
@RequiredArgsConstructor
public class NutritionController {

    private final JournalAlimentaireService journal;
    private final AlimentService aliments;
    private final RecetteService recettes;
    private final SemaineTypeService semaineType;
    private final ObjectifNutritionService objectifs;
    private final PeseeService pesees;
    private final ImportOlympusService importOlympus;
    private final AnalyseRepasService analyseRepas;
    private final OracleService oracle;

    @GetMapping("/journees/{jour}")
    public JourneeDto journee(@AuthenticationPrincipal UserDetails moi, @PathVariable LocalDate jour) {
        return journal.journee(moi.getUsername(), jour);
    }

    @GetMapping("/journees/{jour}/micronutriments")
    public List<NutrimentDto> micronutriments(@AuthenticationPrincipal UserDetails moi, @PathVariable LocalDate jour) {
        return journal.micronutriments(moi.getUsername(), jour);
    }

    @GetMapping("/bilans")
    public List<BilanDuJourDto> bilans(@AuthenticationPrincipal UserDetails moi, @RequestParam LocalDate debut,
            @RequestParam LocalDate fin) {
        return journal.bilans(moi.getUsername(), debut, fin);
    }

    @PostMapping("/consommations")
    public AjoutDto ajouter(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody AjoutRepasRequest demande) {
        return journal.ajouter(moi.getUsername(), demande);
    }

    @PostMapping("/consommations/copie")
    public AjoutDto copier(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody CopieRequest demande) {
        return journal.copier(moi.getUsername(), demande);
    }

    @PostMapping("/journees/{jour}/prevus")
    public AjoutDto noterLesPrevus(@AuthenticationPrincipal UserDetails moi, @PathVariable LocalDate jour,
            @Valid @RequestBody NoterPrevusRequest demande) {
        return journal.noterLesPrevus(moi.getUsername(), jour, demande);
    }

    @PutMapping("/consommations/{id}")
    public JourneeDto modifier(@AuthenticationPrincipal UserDetails moi, @PathVariable Long id,
            @Valid @RequestBody ModificationConsommationRequest demande) {
        return journal.modifier(moi.getUsername(), id, demande);
    }

    @DeleteMapping("/journees/{jour}/consommations")
    public JourneeDto retirer(@AuthenticationPrincipal UserDetails moi, @PathVariable LocalDate jour,
            @RequestParam List<Long> ids) {
        return journal.supprimer(moi.getUsername(), jour, ids);
    }

    @PostMapping("/analyse")
    public List<LigneAnalyseeDto> analyser(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody AnalyseRepasRequest demande) {
        return analyseRepas.analyser(moi.getUsername(), demande);
    }

    @PostMapping("/oracle")
    public RepasNoteDto oracle(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody OracleRequest demande) {
        return oracle.noter(moi.getUsername(), demande);
    }

    @GetMapping("/oracle/{cle}")
    public ResponseEntity<RepasNoteDto> oracleDejaNote(@AuthenticationPrincipal UserDetails moi,
            @PathVariable String cle) {
        return oracle.dejaNote(moi.getUsername(), cle).map(ResponseEntity::ok)
                .orElseGet(() -> ResponseEntity.noContent().build());
    }

    @GetMapping("/aliments")
    public List<AlimentDto> chercher(@AuthenticationPrincipal UserDetails moi, @RequestParam String q) {
        return aliments.chercher(moi.getUsername(), q);
    }

    @GetMapping("/aliments/recents")
    public List<AlimentRecentDto> recents(@AuthenticationPrincipal UserDetails moi, @RequestParam MomentRepas moment) {
        return aliments.recents(moi.getUsername(), moment);
    }

    @GetMapping("/aliments/marques")
    public List<AlimentDto> marques(@RequestParam String q) {
        return aliments.chercherDesMarques(q);
    }

    @GetMapping("/aliments/code-barres/{code}")
    public AlimentDto codeBarres(@PathVariable String code) {
        return aliments.parCodeBarres(code);
    }

    @PostMapping("/aliments")
    @ResponseStatus(HttpStatus.CREATED)
    public AlimentDto creer(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody NouvelAlimentRequest demande) {
        return aliments.creer(moi.getUsername(), demande);
    }

    @DeleteMapping("/aliments/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void archiver(@AuthenticationPrincipal UserDetails moi, @PathVariable Long id) {
        aliments.archiver(moi.getUsername(), id);
    }

    @GetMapping("/recettes")
    public List<RecetteDto> recettes(@AuthenticationPrincipal UserDetails moi) {
        return recettes.lister(moi.getUsername());
    }

    @PostMapping("/recettes")
    @ResponseStatus(HttpStatus.CREATED)
    public RecetteDto creerRecette(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody RecetteRequest demande) {
        return recettes.creer(moi.getUsername(), demande);
    }

    @PutMapping("/recettes/{id}")
    public RecetteDto modifierRecette(@AuthenticationPrincipal UserDetails moi, @PathVariable Long id,
            @Valid @RequestBody RecetteRequest demande) {
        return recettes.modifier(moi.getUsername(), id, demande);
    }

    @DeleteMapping("/recettes/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimerRecette(@AuthenticationPrincipal UserDetails moi, @PathVariable Long id) {
        recettes.supprimer(moi.getUsername(), id);
    }

    @GetMapping("/semaine")
    public List<RepasPrevuDto> semaine(@AuthenticationPrincipal UserDetails moi) {
        return semaineType.lister(moi.getUsername());
    }

    @PostMapping("/semaine")
    @ResponseStatus(HttpStatus.CREATED)
    public RepasPrevuDto prevoir(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody RepasPrevuRequest demande) {
        return semaineType.ajouter(moi.getUsername(), demande);
    }

    @DeleteMapping("/semaine/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void neplusPrevoir(@AuthenticationPrincipal UserDetails moi, @PathVariable Long id) {
        semaineType.supprimer(moi.getUsername(), id);
    }

    @GetMapping("/objectif")
    public ObjectifNutritionDto objectif(@AuthenticationPrincipal UserDetails moi) {
        return objectifs.lire(moi.getUsername());
    }

    @PutMapping("/objectif")
    public ObjectifNutritionDto definirObjectif(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody ObjectifNutritionRequest demande) {
        return objectifs.definir(moi.getUsername(), demande);
    }

    @GetMapping("/pesees")
    public List<PeseeDto> pesees(@AuthenticationPrincipal UserDetails moi, @RequestParam LocalDate debut,
            @RequestParam LocalDate fin) {
        return pesees.entre(moi.getUsername(), debut, fin);
    }

    @PostMapping("/pesees")
    public PeseeDto peser(@AuthenticationPrincipal UserDetails moi, @Valid @RequestBody PeseeDto pesee) {
        return pesees.peser(moi.getUsername(), pesee);
    }

    @DeleteMapping("/pesees/{jour}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void retirerPesee(@AuthenticationPrincipal UserDetails moi, @PathVariable LocalDate jour) {
        pesees.supprimer(moi.getUsername(), jour);
    }

    @GetMapping("/import")
    public ImportOlympusDto etatImport(@AuthenticationPrincipal UserDetails moi) {
        return importOlympus.etat(moi.getUsername());
    }

    @PostMapping("/import")
    public ImportOlympusDto importer(@AuthenticationPrincipal UserDetails moi) {
        return importOlympus.importer(moi.getUsername());
    }

    @PostMapping("/import/compte")
    public ImportOlympusDto importerDepuis(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody ImportOlympusRequest demande) {
        return importOlympus.rattacherEtImporter(moi.getUsername(), demande.pseudo(), demande.motDePasse());
    }
}
