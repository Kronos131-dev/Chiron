package com.kronos.chiron.performance.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.performance.dto.ExercisePerformanceDto;
import com.kronos.chiron.performance.dto.PerformanceRecordDto;
import com.kronos.chiron.performance.dto.PerformanceSummaryDto;
import com.kronos.chiron.performance.service.PerformanceService;
import com.kronos.chiron.utilisateur.service.ProfileService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/performance")
@RequiredArgsConstructor
public class PerformanceController {

    private final PerformanceService performanceService;
    private final ProfileService profileService;
    private final AuthenticatedUserService authenticatedUserService;

    @GetMapping("/{username}")
    public ResponseEntity<PerformanceSummaryDto> getSummary(@PathVariable String username) {
        exigerProfilVisible(username);
        return ResponseEntity.ok(performanceService.getSummary(username));
    }

    @PostMapping("/{username}/record")
    public ResponseEntity<PerformanceSummaryDto> addRecord(
            @PathVariable String username,
            @RequestBody PerformanceRecordDto dto) {
        authenticatedUserService.requireSelf(username);
        return ResponseEntity.ok(performanceService.addRecord(username, dto));
    }

    @PutMapping("/{username}/bodyweight")
    public ResponseEntity<PerformanceSummaryDto> updateBodyweight(
            @PathVariable String username,
            @RequestBody Map<String, Double> body) {
        authenticatedUserService.requireSelf(username);
        Double poidsCorps = body.get("poidsCorps");
        if (poidsCorps == null || poidsCorps <= 0) {
            return ResponseEntity.badRequest().build();
        }
        return ResponseEntity.ok(performanceService.updateBodyweight(username, poidsCorps));
    }

    @GetMapping("/{username}/history/{exerciseType}")
    public ResponseEntity<List<ExercisePerformanceDto>> getHistory(
            @PathVariable String username,
            @PathVariable String exerciseType) {
        exigerProfilVisible(username);
        return ResponseEntity.ok(performanceService.getHistory(username, exerciseType));
    }

    private void exigerProfilVisible(String username) {
        profileService.exigerProfilVisible(username, authenticatedUserService.getAuthenticatedUsername());
    }
}
