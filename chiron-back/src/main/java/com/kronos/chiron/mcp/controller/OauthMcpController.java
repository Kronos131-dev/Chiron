package com.kronos.chiron.mcp.controller;

import com.kronos.chiron.mcp.dto.AccesMcpDto;
import com.kronos.chiron.mcp.dto.AutorisationRequest;
import com.kronos.chiron.mcp.dto.ClientInscritDto;
import com.kronos.chiron.mcp.dto.ClientMcpDto;
import com.kronos.chiron.mcp.dto.EchangeRequest;
import com.kronos.chiron.mcp.dto.InscriptionClientRequest;
import com.kronos.chiron.mcp.dto.JetonsDto;
import com.kronos.chiron.mcp.dto.RedirectionDto;
import com.kronos.chiron.mcp.service.AccesMcpService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.CacheControl;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.security.core.userdetails.UserDetails;
import org.springframework.web.bind.annotation.*;
import java.net.URLDecoder;
import java.nio.charset.StandardCharsets;
import java.util.Base64;
import java.util.List;
import java.util.Map;

@RestController
@RequiredArgsConstructor
public class OauthMcpController {

    private static final String BASIC = "Basic ";

    private final AccesMcpService acces;

    @GetMapping({"/.well-known/oauth-protected-resource", "/.well-known/oauth-protected-resource/api/mcp"})
    public Map<String, Object> ressource() {
        return Map.of("resource", acces.ressource(), "resource_name", "Chiron",
                "authorization_servers", List.of(acces.emetteur()),
                "scopes_supported", List.of("chiron"), "bearer_methods_supported", List.of("header"));
    }

    @GetMapping("/.well-known/oauth-authorization-server")
    public Map<String, Object> serveur() {
        return Map.ofEntries(
                Map.entry("issuer", acces.emetteur()),
                Map.entry("authorization_endpoint", acces.emetteur() + "/autoriser"),
                Map.entry("token_endpoint", acces.ressource() + "/oauth/jeton"),
                Map.entry("registration_endpoint", acces.ressource() + "/oauth/inscription"),
                Map.entry("revocation_endpoint", acces.ressource() + "/oauth/revocation"),
                Map.entry("response_types_supported", List.of("code")),
                Map.entry("grant_types_supported", List.of("authorization_code", "refresh_token")),
                Map.entry("code_challenge_methods_supported", List.of("S256")),
                Map.entry("token_endpoint_auth_methods_supported",
                        List.of("none", "client_secret_post", "client_secret_basic")),
                Map.entry("scopes_supported", List.of("chiron", "chiron:lecture")),
                Map.entry("authorization_response_iss_parameter_supported", true));
    }

    @PostMapping("/api/mcp/oauth/inscription")
    @ResponseStatus(HttpStatus.CREATED)
    public ClientInscritDto inscrire(@RequestBody InscriptionClientRequest demande) {
        return acces.inscrire(demande);
    }

    @PostMapping(value = "/api/mcp/oauth/jeton", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public ResponseEntity<JetonsDto> jeton(@RequestParam Map<String, String> champs,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String entete) {
        String[] identite = identite(champs, entete);
        JetonsDto reponse = acces.echanger(new EchangeRequest(champs.get("grant_type"), champs.get("code"),
                champs.get("redirect_uri"), champs.get("code_verifier"), champs.get("refresh_token"),
                identite[0], identite[1]));
        HttpStatus statut = reponse.erreur() == null
                ? HttpStatus.OK
                : "invalid_client".equals(reponse.erreur()) ? HttpStatus.UNAUTHORIZED : HttpStatus.BAD_REQUEST;
        return ResponseEntity.status(statut).cacheControl(CacheControl.noStore()).body(reponse);
    }

    @PostMapping(value = "/api/mcp/oauth/revocation", consumes = MediaType.APPLICATION_FORM_URLENCODED_VALUE)
    public void revoquer(@RequestParam("token") String jeton) {
        acces.revoquer(jeton);
    }

    @GetMapping("/api/mcp/oauth/client")
    public ClientMcpDto presenter(@RequestParam String clientId, @RequestParam String redirection) {
        return acces.presenter(clientId, redirection);
    }

    @PostMapping("/api/mcp/oauth/autorisation")
    public RedirectionDto autoriser(@AuthenticationPrincipal UserDetails moi,
            @Valid @RequestBody AutorisationRequest demande) {
        return acces.repondre(moi.getUsername(), demande);
    }

    @GetMapping("/api/mcp/acces")
    public List<AccesMcpDto> lister(@AuthenticationPrincipal UserDetails moi) {
        return acces.lister(moi.getUsername());
    }

    @DeleteMapping("/api/mcp/acces/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void supprimer(@AuthenticationPrincipal UserDetails moi, @PathVariable Long id) {
        acces.supprimer(moi.getUsername(), id);
    }

    private static String[] identite(Map<String, String> champs, String entete) {
        if (entete == null || !entete.startsWith(BASIC)) {
            return new String[]{champs.get("client_id"), champs.get("client_secret")};
        }
        String clair = new String(Base64.getDecoder().decode(entete.substring(BASIC.length()).strip()),
                StandardCharsets.UTF_8);
        String[] parts = clair.split(":", 2);
        return new String[]{decoder(parts[0]), parts.length > 1 ? decoder(parts[1]) : null};
    }

    private static String decoder(String valeur) {
        return URLDecoder.decode(valeur, StandardCharsets.UTF_8);
    }
}
