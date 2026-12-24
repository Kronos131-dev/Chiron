package com.kronos.chiron.stats.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.stats.dto.BodyCompositionStatsDto;
import com.kronos.chiron.stats.dto.BodyweightStatsDto;
import com.kronos.chiron.stats.dto.ComparaisonHebdoDto;
import com.kronos.chiron.stats.dto.ExerciseListItemDto;
import com.kronos.chiron.stats.dto.ExerciseProgressPointDto;
import com.kronos.chiron.stats.dto.MuscleRecuperationDto;
import com.kronos.chiron.stats.dto.MuscleStatsDto;
import com.kronos.chiron.stats.dto.NutritionStatsDto;
import com.kronos.chiron.stats.dto.SemaineDto;
import com.kronos.chiron.stats.dto.StatsOverviewDto;
import com.kronos.chiron.stats.dto.WeeklyVolumePointDto;
import com.kronos.chiron.stats.service.BilanHebdoService;
import com.kronos.chiron.stats.service.RecuperationService;
import com.kronos.chiron.stats.service.StatsService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/stats")
@RequiredArgsConstructor
public class StatsController {

    private final StatsService statsService;
    private final RecuperationService recuperationService;
    private final BilanHebdoService bilanHebdoService;
    private final AuthenticatedUserService authenticatedUserService;

    @GetMapping("/overview")
    public ResponseEntity<StatsOverviewDto> overview(Authentication auth) {
        return ResponseEntity.ok(statsService.getOverview(auth.getName()));
    }

    @GetMapping("/semaine")
    public ResponseEntity<SemaineDto> semaine(Authentication auth) {
        return ResponseEntity.ok(statsService.getSemaine(auth.getName()));
    }

    @GetMapping("/bilan-hebdo")
    public ComparaisonHebdoDto bilanHebdo(@RequestParam(required = false) LocalDate semaine) {
        return bilanHebdoService.comparer(authenticatedUserService.getAuthenticatedUser(), semaine);
    }

    @GetMapping("/recuperation")
    public ResponseEntity<List<MuscleRecuperationDto>> recuperation(Authentication auth) {
        return ResponseEntity.ok(recuperationService.getRecuperation(auth.getName()));
    }

    @GetMapping("/volume")
    public ResponseEntity<List<WeeklyVolumePointDto>> volume(
            @RequestParam(defaultValue = "12") int weeks, Authentication auth) {
        return ResponseEntity.ok(statsService.getWeeklyVolume(auth.getName(), weeks));
    }

    @GetMapping("/muscles")
    public ResponseEntity<MuscleStatsDto> muscles(
            @RequestParam(defaultValue = "30") int days, Authentication auth) {
        return ResponseEntity.ok(statsService.getMuscleStats(auth.getName(), days));
    }

    @GetMapping("/exercises")
    public ResponseEntity<List<ExerciseListItemDto>> exercises(Authentication auth) {
        return ResponseEntity.ok(statsService.getExerciseList(auth.getName()));
    }

    @GetMapping("/exercises/progress")
    public ResponseEntity<List<ExerciseProgressPointDto>> exerciseProgress(
            @RequestParam String nom, Authentication auth) {
        return ResponseEntity.ok(statsService.getExerciseProgress(auth.getName(), nom));
    }

    @GetMapping("/nutrition")
    public ResponseEntity<NutritionStatsDto> nutrition(
            @RequestParam(defaultValue = "30") int days, Authentication auth) {
        return ResponseEntity.ok(statsService.getNutrition(auth.getName(), days));
    }

    @GetMapping("/bodyweight")
    public ResponseEntity<BodyweightStatsDto> bodyweight(
            @RequestParam(defaultValue = "90") int days, Authentication auth) {
        return ResponseEntity.ok(statsService.getBodyweight(auth.getName(), days));
    }

    @GetMapping("/body-composition")
    public ResponseEntity<BodyCompositionStatsDto> bodyComposition(
            @RequestParam(defaultValue = "180") int days, Authentication auth) {
        return ResponseEntity.ok(statsService.getBodyComposition(auth.getName(), days));
    }
}
