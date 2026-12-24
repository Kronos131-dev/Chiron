package com.kronos.chiron.exercice.controller;

import com.kronos.chiron.exercice.dto.ExerciceCatalogueDto;
import com.kronos.chiron.exercice.dto.ExerciceDefinitionDto;
import com.kronos.chiron.exercice.service.ExerciceDefinitionService;
import com.kronos.chiron.exercice.service.ExerciceDataImporter;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.time.Duration;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/exercices")
@RequiredArgsConstructor
public class ExerciceDefinitionController {

    private static final Duration DUREE_CATALOGUE = Duration.ofMinutes(10);
    private static final Duration DUREE_IMAGE = Duration.ofDays(30);

    private final ExerciceDefinitionService service;
    private final ExerciceDataImporter importer;

    @GetMapping
    public ResponseEntity<List<ExerciceDefinitionDto>> search(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String muscle,
            @RequestParam(required = false) String equipement,
            @RequestParam(required = false) String difficulte) {
        return ResponseEntity.ok(service.search(q, muscle, equipement, difficulte));
    }

    @GetMapping("/catalogue")
    public ResponseEntity<List<ExerciceCatalogueDto>> catalogue() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(DUREE_CATALOGUE).cachePrivate())
                .body(service.catalogue());
    }

    @GetMapping("/fiches")
    public ResponseEntity<List<ExerciceDefinitionDto>> fiches() {
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(DUREE_CATALOGUE).cachePrivate())
                .body(service.fiches());
    }

    @GetMapping("/{id}")
    public ResponseEntity<ExerciceDefinitionDto> getById(@PathVariable Long id) {
        return ResponseEntity.ok(service.getById(id));
    }

    @GetMapping("/{id}/image/{index}")
    public ResponseEntity<Resource> streamImage(@PathVariable Long id, @PathVariable int index,
            @RequestParam(required = false) Integer largeur) {
        Resource image = service.streamImage(id, index, largeur);
        return ResponseEntity.ok()
                .cacheControl(CacheControl.maxAge(DUREE_IMAGE).cachePublic())
                .contentType(MediaType.IMAGE_JPEG)
                .body(image);
    }

    @PostMapping(value = "/import", consumes = org.springframework.http.MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<Map<String, Object>> importDataset(
            @RequestParam("file") MultipartFile file,
            @RequestParam(value = "imageDir", required = false) String imageDir) throws IOException {
        Path tmp = Files.createTempFile("exercicedb-", ".json");
        file.transferTo(tmp);
        int count = importer.importFromFile(tmp, imageDir != null ? Path.of(imageDir) : null);
        Files.deleteIfExists(tmp);
        return ResponseEntity.ok(Map.of("imported", count));
    }
}
