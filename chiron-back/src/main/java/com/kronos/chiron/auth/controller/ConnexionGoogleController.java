package com.kronos.chiron.auth.controller;

import com.kronos.chiron.auth.dto.AuthenticationResponse;
import com.kronos.chiron.auth.dto.DepartGoogleDto;
import com.kronos.chiron.auth.dto.DepartGoogleRequest;
import com.kronos.chiron.auth.dto.InscriptionGoogleRequest;
import com.kronos.chiron.auth.dto.PreuveGoogleRequest;
import com.kronos.chiron.auth.dto.RattachementGoogleRequest;
import com.kronos.chiron.auth.dto.RetourGoogleDto;
import com.kronos.chiron.auth.dto.SessionGoogleDto;
import com.kronos.chiron.auth.service.ConnexionGoogleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.net.URI;
import java.nio.charset.StandardCharsets;

@RestController
@RequestMapping("/api/auth/google")
@RequiredArgsConstructor
public class ConnexionGoogleController {

    private static final String PAGE_DE_RETOUR = """
            <!DOCTYPE html>
            <html lang="fr">
            <head>
              <meta charset="utf-8">
              <meta name="viewport" content="width=device-width, initial-scale=1">
              <title>Chiron</title>
              <style>
                body { margin:0; min-height:100vh; display:grid; place-items:center; padding:1.5rem;
                       box-sizing:border-box; font-family:system-ui,sans-serif; background:#120d0a; color:#f3e9dc; }
                a { display:block; padding:1rem 1.75rem; border-radius:14px; background:#d98a4e; color:#1b0f07;
                    font-size:1.1rem; font-weight:700; text-decoration:none; }
              </style>
            </head>
            <body>
              <a id="retour" href="%1$s">Retourner dans Chiron</a>
              <script>location.replace(document.getElementById('retour').href);</script>
            </body>
            </html>
            """;

    private final ConnexionGoogleService service;

    @PostMapping("/depart")
    public DepartGoogleDto partir(@Valid @RequestBody DepartGoogleRequest demande) {
        return service.partir(demande);
    }

    @GetMapping("/callback")
    public ResponseEntity<String> revenir(@RequestParam(required = false) String code,
            @RequestParam(required = false) String state,
            @RequestParam(required = false) String error) {
        RetourGoogleDto retour = service.revenir(code, state, error);
        return retour.natif() ? ouvrirLApplication(retour.adresse()) : rediriger(retour.adresse());
    }

    @PostMapping("/session")
    public SessionGoogleDto ouvrirSession(@Valid @RequestBody PreuveGoogleRequest preuve) {
        return service.ouvrirSession(preuve);
    }

    @PostMapping("/inscription")
    public AuthenticationResponse inscrire(@Valid @RequestBody InscriptionGoogleRequest demande) {
        return service.inscrire(demande);
    }

    @PostMapping("/rattachement")
    public AuthenticationResponse rattacher(@Valid @RequestBody RattachementGoogleRequest demande) {
        return service.rattacher(demande);
    }

    private static ResponseEntity<String> rediriger(String adresse) {
        return ResponseEntity.status(HttpStatus.FOUND)
                .location(URI.create(adresse))
                .cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .build();
    }

    // WHY: Chrome bloque parfois une redirection vers une application quand personne n'a touché la
    // page, ce qui arrive si Google reconnaît le compte sans rien demander. Le bouton reste alors le
    // seul chemin de retour.
    private static ResponseEntity<String> ouvrirLApplication(String adresse) {
        return ResponseEntity.ok()
                .contentType(new MediaType(MediaType.TEXT_HTML, StandardCharsets.UTF_8))
                .cacheControl(CacheControl.noStore())
                .header("Referrer-Policy", "no-referrer")
                .body(PAGE_DE_RETOUR.formatted(adresse));
    }
}
