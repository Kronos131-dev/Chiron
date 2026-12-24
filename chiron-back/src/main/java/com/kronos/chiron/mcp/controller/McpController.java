package com.kronos.chiron.mcp.controller;

import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EnteteMcp;
import com.kronos.chiron.mcp.dto.ReponseMcp;
import com.kronos.chiron.mcp.service.AccesMcpService;
import com.kronos.chiron.mcp.service.ServeurMcp;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;

import java.util.Optional;

@RestController
@RequiredArgsConstructor
public class McpController {

    private static final String BEARER = "Bearer ";

    private final AccesMcpService acces;
    private final ServeurMcp serveur;

    @PostMapping("/api/mcp")
    public ResponseEntity<Object> recevoir(@RequestBody JsonNode message,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String jeton,
            @RequestHeader(value = "MCP-Protocol-Version", required = false) String version,
            @RequestHeader(value = "Mcp-Method", required = false) String methode,
            @RequestHeader(value = "Mcp-Name", required = false) String nom) {
        Optional<CompteOuvert> compte = Optional.ofNullable(jeton)
                .filter(valeur -> valeur.startsWith(BEARER))
                .flatMap(valeur -> acces.ouvrir(valeur.substring(BEARER.length()).strip()));
        if (compte.isEmpty()) return refuser(jeton != null);
        ReponseMcp reponse = serveur.traiter(new EnteteMcp(version, methode, nom), message, compte.get());
        return ResponseEntity.status(reponse.statut()).body(reponse.corps());
    }

    private ResponseEntity<Object> refuser(boolean jetonPresente) {
        String defi = "Bearer resource_metadata=\"" + acces.emetteur()
                + "/.well-known/oauth-protected-resource/api/mcp\", scope=\"chiron\""
                + (jetonPresente ? ", error=\"invalid_token\"" : "");
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).header(HttpHeaders.WWW_AUTHENTICATE, defi).build();
    }
}
