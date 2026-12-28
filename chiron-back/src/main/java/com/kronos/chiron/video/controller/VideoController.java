package com.kronos.chiron.video.controller;

import com.kronos.chiron.core.security.AuthenticatedUserService;
import com.kronos.chiron.video.dto.EchecEnvoiVideoDto;
import com.kronos.chiron.video.dto.FichierVideoDto;
import com.kronos.chiron.video.dto.OuvertureVideoDto;
import com.kronos.chiron.video.dto.VideoDto;
import com.kronos.chiron.video.service.LienVideo;
import com.kronos.chiron.video.service.VideoSerieService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.core.io.FileSystemResource;
import org.springframework.core.io.Resource;
import org.springframework.http.CacheControl;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.io.InputStream;
import java.util.UUID;

@RestController
@RequestMapping("/api/videos")
@RequiredArgsConstructor
public class VideoController {

    private final AuthenticatedUserService authenticatedUserService;
    private final VideoSerieService videos;

    @PostMapping
    public ResponseEntity<VideoDto> ouvrir(@Valid @RequestBody OuvertureVideoDto ouverture) {
        return ResponseEntity.ok(videos.ouvrir(athlete(), ouverture));
    }

    @PutMapping(value = "/{cle}/morceaux", consumes = MediaType.APPLICATION_OCTET_STREAM_VALUE)
    public ResponseEntity<VideoDto> recevoir(@PathVariable UUID cle, @RequestParam long debut, InputStream morceau) {
        return ResponseEntity.ok(videos.recevoir(athlete(), cle, debut, morceau));
    }

    @PostMapping("/{cle}/echecs")
    public ResponseEntity<Void> signaler(@PathVariable UUID cle, @Valid @RequestBody EchecEnvoiVideoDto echec) {
        videos.signaler(athlete(), cle, echec);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/{cle}")
    public ResponseEntity<VideoDto> lire(@PathVariable UUID cle) {
        return ResponseEntity.ok(videos.lire(athlete(), cle));
    }

    @DeleteMapping("/{cle}")
    public ResponseEntity<Void> supprimer(@PathVariable UUID cle) {
        videos.supprimer(athlete(), cle);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/fichier/{numero}")
    public ResponseEntity<Resource> fichier(@PathVariable Long numero, @RequestParam long expire,
            @RequestParam String signature) {
        FichierVideoDto fichier = videos.fichier(numero, expire, signature);
        return ResponseEntity.ok().contentType(MediaType.parseMediaType(fichier.typeMime()))
                .cacheControl(CacheControl.maxAge(LienVideo.VALIDITE).cachePrivate())
                .body(new FileSystemResource(fichier.chemin()));
    }

    private Long athlete() {
        return authenticatedUserService.getAuthenticatedUser().getId();
    }
}
