package com.kronos.chiron.mcp.controller;

import com.kronos.chiron.mcp.service.AccesMcpService;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.mcp.service.DescriptionOutil;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestHeader;
import org.springframework.web.bind.annotation.RestController;
import tools.jackson.databind.JsonNode;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequiredArgsConstructor
public class McpController {

    private static final String BEARER = "Bearer ";
    private static final List<String> VERSIONS = List.of("2025-11-25", "2025-06-18", "2025-03-26");
    private static final int METHODE_INCONNUE = -32601;
    private static final int REQUETE_INVALIDE = -32600;
    private static final int PARAMETRES_INVALIDES = -32602;
    private static final int VERSION_INCONNUE = -32022;
    private static final String CONSIGNES = """
            Chiron est le carnet d'entraînement, de nutrition et de récupération de l'utilisateur. Réponds dans sa \
            langue. Commence chaque conversation par lireContexte : il donne la date, le profil, les blessures, la \
            forme et la journée. Lis les données avec les outils au lieu de les supposer.
            Écrire : ce que l'utilisateur dit avoir fait, mangé ou pesé s'enregistre tout de suite. Chaque écriture \
            rend un numéro d'action ; annulerAction la défait. Pour un outil destructif, décris le changement et \
            attends son accord.
            Repas (photo, voix ou texte) : identifie chaque aliment et estime sa masse telle que servie, huile et \
            sauces comprises, puis appelle enregistrerRepas une seule fois. La table ne contient que des aliments \
            bruts, crus ou secs : pour un aliment pesé cuit, passe cuit=true et l'outil convertit. Pour un plat \
            préparé, fournis toi-même kcal et macros de la portion.
            Vidéo d'un mouvement : ne décris que ce qui est visible (amplitude, trajectoire, tempo, symétrie, \
            gainage) et dis ce que l'angle ne montre pas. Compare avec chercherExercices, lireExercice et lireNotes, \
            conserve le bilan avec enregistrerBilanMouvement, puis propose un ajustement.
            Une douleur signalée relève d'un professionnel de santé.
            """;

    private final AccesMcpService acces;
    private final CatalogueOutils outils;

    @PostMapping("/api/mcp")
    public ResponseEntity<Object> recevoir(@RequestBody JsonNode message,
            @RequestHeader(value = HttpHeaders.AUTHORIZATION, required = false) String entete,
            @RequestHeader(value = "MCP-Protocol-Version", required = false) String version) {
        Optional<Long> utilisateur = Optional.ofNullable(entete)
                .filter(valeur -> valeur.startsWith(BEARER))
                .flatMap(valeur -> acces.utilisateurDe(valeur.substring(BEARER.length()).strip()));
        if (utilisateur.isEmpty()) return refuser(entete != null);

        JsonNode id = message.get("id");
        String methode = message.path("method").asString("");
        if (version != null && !VERSIONS.contains(version)) {
            return ResponseEntity.badRequest().body(erreur(id, VERSION_INCONNUE, "Unsupported protocol version",
                    Map.of("supported", VERSIONS, "requested", version)));
        }
        if (!message.isObject() || methode.isEmpty()) {
            return ResponseEntity.badRequest().body(erreur(null, REQUETE_INVALIDE, "Invalid Request", null));
        }
        if (id == null) return ResponseEntity.accepted().build();
        return ResponseEntity.ok(repondre(id, methode, message.path("params"), utilisateur.get()));
    }

    private Map<String, Object> repondre(JsonNode id, String methode, JsonNode parametres, Long utilisateurId) {
        return switch (methode) {
            case "initialize" -> resultat(id, accueil(parametres.path("protocolVersion").asString("")));
            case "ping" -> resultat(id, Map.of());
            case "tools/list" -> resultat(id, Map.of("tools",
                    outils.pour(Origine.ASSISTANT).stream().map(DescriptionOutil::de).toList()));
            case "tools/call" -> appeler(id, parametres, utilisateurId);
            default -> erreur(id, METHODE_INCONNUE, "Method not found", null);
        };
    }

    private Map<String, Object> accueil(String voulue) {
        return Map.of("protocolVersion", VERSIONS.contains(voulue) ? voulue : VERSIONS.getFirst(),
                "capabilities", Map.of("tools", Map.of()),
                "serverInfo", Map.of("name", "chiron", "title", "Chiron", "version", "2.0.0"),
                "instructions", CONSIGNES);
    }

    private Map<String, Object> appeler(JsonNode id, JsonNode parametres, Long utilisateurId) {
        String nom = parametres.path("name").asString("");
        if (outils.pour(Origine.ASSISTANT).stream().noneMatch(outil -> outil.nom().equals(nom))) {
            return erreur(id, PARAMETRES_INVALIDES, "Unknown tool", null);
        }
        JsonNode arguments = parametres.get("arguments");
        CatalogueOutils.Issue issue = outils.executer(nom,
                arguments == null || arguments.isNull() ? "{}" : arguments.toString(),
                Tour.deLAssistant(utilisateurId));
        return resultat(id, Map.of("content", List.of(Map.of("type", "text", "text", issue.texte())), "isError",
                issue.erreur()));
    }

    private ResponseEntity<Object> refuser(boolean jetonPresente) {
        String defi = "Bearer resource_metadata=\"" + acces.emetteur()
                + "/.well-known/oauth-protected-resource/api/mcp\", scope=\"chiron\""
                + (jetonPresente ? ", error=\"invalid_token\"" : "");
        return ResponseEntity.status(HttpStatus.UNAUTHORIZED).header(HttpHeaders.WWW_AUTHENTICATE, defi).build();
    }

    private static Map<String, Object> resultat(JsonNode id, Object resultat) {
        return enveloppe(id, "result", resultat);
    }

    private static Map<String, Object> erreur(JsonNode id, int code, String message, Object details) {
        Map<String, Object> erreur = new LinkedHashMap<>(Map.of("code", code, "message", message));
        if (details != null) erreur.put("data", details);
        return enveloppe(id, "error", erreur);
    }

    private static Map<String, Object> enveloppe(JsonNode id, String cle, Object valeur) {
        Map<String, Object> reponse = new LinkedHashMap<>();
        reponse.put("jsonrpc", "2.0");
        reponse.put("id", id);
        reponse.put(cle, valeur);
        return reponse;
    }
}
