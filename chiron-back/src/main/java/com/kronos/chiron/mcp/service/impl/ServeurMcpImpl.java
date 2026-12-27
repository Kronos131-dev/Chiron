package com.kronos.chiron.mcp.service.impl;

import com.kronos.chiron.coach.dto.ActionDto;
import com.kronos.chiron.coach.model.Origine;
import com.kronos.chiron.coach.tools.CatalogueOutils;
import com.kronos.chiron.coach.tools.CatalogueOutils.Issue;
import com.kronos.chiron.coach.tools.CatalogueOutils.Outil;
import com.kronos.chiron.coach.tools.Tour;
import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EnteteMcp;
import com.kronos.chiron.mcp.dto.ReponseMcp;
import com.kronos.chiron.mcp.model.DemandePrete;
import com.kronos.chiron.mcp.service.AccesMcpService;
import com.kronos.chiron.mcp.service.ConsignesMcp;
import com.kronos.chiron.mcp.service.DescriptionOutil;
import com.kronos.chiron.mcp.service.ServeurMcp;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import tools.jackson.databind.JsonNode;

import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.Arrays;
import java.util.Base64;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
public class ServeurMcpImpl implements ServeurMcp {

    private static final String ACTUELLE = "2026-07-28";
    private static final List<String> A_POIGNEE_DE_MAIN = List.of("2025-11-25", "2025-06-18", "2025-03-26");
    private static final List<String> VERSIONS = Stream.concat(Stream.of(ACTUELLE), A_POIGNEE_DE_MAIN.stream())
            .toList();
    private static final String VERSION_DU_MESSAGE = "io.modelcontextprotocol/protocolVersion";
    private static final String CAPACITES_DU_CLIENT = "io.modelcontextprotocol/clientCapabilities";
    private static final String IDENTITE_DU_SERVEUR = "io.modelcontextprotocol/serverInfo";
    private static final Set<String> METHODES_NOMMEES = Set.of("tools/call", "prompts/get");
    private static final String BASE64_DEBUT = "=?base64?";
    private static final String BASE64_FIN = "?=";
    private static final Map<String, Object> CAPACITES = Map.of("tools", Map.of(), "prompts", Map.of());
    private static final long FRAICHEUR_MS = Duration.ofMinutes(5).toMillis();

    private static final int OK = 200;
    private static final int ACCEPTEE = 202;
    private static final int REFUSEE = 400;
    private static final int ABSENTE = 404;

    private static final int REQUETE_INVALIDE = -32600;
    private static final int METHODE_INCONNUE = -32601;
    private static final int PARAMETRES_INVALIDES = -32602;
    private static final int ENTETE_DIFFERENT = -32020;
    private static final int VERSION_INCONNUE = -32022;

    private final CatalogueOutils outils;
    private final AccesMcpService acces;

    @Override
    public ReponseMcp traiter(EnteteMcp entete, JsonNode message, CompteOuvert compte) {
        String methode = message.path("method").asString("");
        if (!message.isObject() || methode.isEmpty()) {
            return erreur(null, REFUSEE, REQUETE_INVALIDE, "Invalid Request", null);
        }
        JsonNode id = message.get("id");
        JsonNode parametres = message.path("params");
        String declaree = parametres.path("_meta").path(VERSION_DU_MESSAGE).asString(null);
        String voulue = entete.version() == null ? declaree : entete.version();
        if (voulue != null && !VERSIONS.contains(voulue)) {
            return erreur(id, REFUSEE, VERSION_INCONNUE, "Unsupported protocol version",
                    Map.of("supported", VERSIONS, "requested", voulue));
        }
        if (id == null) return new ReponseMcp(ACCEPTEE, null);
        boolean sansPoigneeDeMain = ACTUELLE.equals(entete.version()) || ACTUELLE.equals(declaree);
        if (sansPoigneeDeMain && !"initialize".equals(methode)) {
            return actuelle(id, entete, methode, parametres, compte);
        }
        return aPoigneeDeMain(id, methode, parametres, compte);
    }

    private ReponseMcp actuelle(JsonNode id, EnteteMcp entete, String methode, JsonNode parametres,
            CompteOuvert compte) {
        Optional<ReponseMcp> refus = defautDeForme(id, entete, methode, parametres);
        if (refus.isPresent()) return refus.get();
        return switch (methode) {
            case "server/discover" -> resultat(id, signe(memorisable(Map.of("supportedVersions", VERSIONS,
                    "capabilities", CAPACITES, "instructions", ConsignesMcp.pour(compte)))));
            case "tools/list" -> resultat(id, signe(memorisable(listeDesOutils(compte))));
            case "tools/call" -> appeler(id, parametres, compte, true);
            case "prompts/list" -> resultat(id, signe(memorisable(listeDesDemandes())));
            case "prompts/get" -> demande(id, parametres, true);
            default -> erreur(id, ABSENTE, METHODE_INCONNUE, "Method not found", null);
        };
    }

    private ReponseMcp aPoigneeDeMain(JsonNode id, String methode, JsonNode parametres, CompteOuvert compte) {
        return switch (methode) {
            case "initialize" -> resultat(id, accueil(parametres.path("protocolVersion").asString(""), compte));
            case "ping" -> resultat(id, Map.of());
            case "tools/list" -> resultat(id, listeDesOutils(compte));
            case "tools/call" -> appeler(id, parametres, compte, false);
            case "prompts/list" -> resultat(id, listeDesDemandes());
            case "prompts/get" -> demande(id, parametres, false);
            default -> erreur(id, OK, METHODE_INCONNUE, "Method not found", null);
        };
    }

    // WHY: le protocole double la méthode et le nom dans les en-têtes, pour les relais qui ne lisent pas le
    // corps. Un écart entre les deux laisserait passer un appel qu'un relais croit avoir filtré.
    private static Optional<ReponseMcp> defautDeForme(JsonNode id, EnteteMcp entete, String methode,
            JsonNode parametres) {
        JsonNode meta = parametres.path("_meta");
        String declaree = meta.path(VERSION_DU_MESSAGE).asString(null);
        if (declaree == null || !meta.path(CAPACITES_DU_CLIENT).isObject()) {
            return Optional.of(erreur(id, REFUSEE, PARAMETRES_INVALIDES,
                    "Missing required _meta field: " + (declaree == null ? VERSION_DU_MESSAGE : CAPACITES_DU_CLIENT),
                    null));
        }
        String nom = METHODES_NOMMEES.contains(methode) ? parametres.path("name").asString("") : null;
        return ecart("MCP-Protocol-Version", entete.version(), declaree)
                .or(() -> ecart("Mcp-Method", entete.methode(), methode))
                .or(() -> nom == null ? Optional.empty() : ecart("Mcp-Name", enClair(entete.nom()), nom))
                .map(detail -> erreur(id, REFUSEE, ENTETE_DIFFERENT, "Header mismatch: " + detail, null));
    }

    private static Optional<String> ecart(String entete, String recu, String attendu) {
        if (recu == null) return Optional.of(entete + " header is missing or malformed");
        return recu.equals(attendu)
                ? Optional.empty()
                : Optional.of(entete + " header does not match the request body");
    }

    private static String enClair(String valeur) {
        if (valeur == null || !valeur.startsWith(BASE64_DEBUT) || !valeur.endsWith(BASE64_FIN)) return valeur;
        try {
            return new String(Base64.getDecoder().decode(valeur.substring(BASE64_DEBUT.length(),
                    Math.max(BASE64_DEBUT.length(), valeur.length() - BASE64_FIN.length()))), StandardCharsets.UTF_8);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private Map<String, Object> accueil(String voulue, CompteOuvert compte) {
        return Map.of("protocolVersion", A_POIGNEE_DE_MAIN.contains(voulue) ? voulue : A_POIGNEE_DE_MAIN.getFirst(),
                "capabilities", CAPACITES, "serverInfo", identite(), "instructions", ConsignesMcp.pour(compte));
    }

    private Map<String, Object> identite() {
        return Map.of("name", "chiron", "title", "Chiron", "version", "3.0.0",
                "description", "Carnet d'entraînement, de nutrition et de récupération", "websiteUrl", acces.emetteur(),
                "icons", List.of(Map.of("src", acces.emetteur() + "/icons/icon-192x192.png", "mimeType", "image/png",
                        "sizes", List.of("192x192"))));
    }

    private Map<String, Object> listeDesOutils(CompteOuvert compte) {
        return Map.of("tools", outils.pour(Origine.ASSISTANT).stream()
                .filter(outil -> permis(outil, compte)).map(DescriptionOutil::de).toList());
    }

    private static boolean permis(Outil outil, CompteOuvert compte) {
        return !compte.lectureSeule() || !outil.nature().ecrit();
    }

    private ReponseMcp appeler(JsonNode id, JsonNode parametres, CompteOuvert compte, boolean actuelle) {
        String nom = parametres.path("name").asString("");
        JsonNode arguments = parametres.path("arguments");
        Outil outil = outils.pour(Origine.ASSISTANT).stream().filter(o -> o.nom().equals(nom)).findFirst()
                .orElse(null);
        if (outil == null) return erreur(id, OK, PARAMETRES_INVALIDES, "Unknown tool", null);
        if (!arguments.isObject() && !arguments.isMissingNode() && !arguments.isNull()) {
            return erreur(id, OK, PARAMETRES_INVALIDES, "Arguments must be an object", null);
        }
        Map<String, Object> resultat = permis(outil, compte)
                ? issue(outil, outils.executer(nom, arguments.isObject() ? arguments.toString() : "{}",
                        Tour.deLAssistant(compte.utilisateurId())))
                : echec("Cet accès est en lecture seule, rien n'a été écrit. Pour écrire, l'utilisateur déconnecte "
                        + "puis reconnecte Chiron en choisissant « Lire et écrire ».");
        return resultat(id, actuelle ? signe(resultat) : resultat);
    }

    private static Map<String, Object> issue(Outil outil, Issue issue) {
        if (issue.erreur()) return echec(issue.texte());
        Map<String, Object> resultat = new LinkedHashMap<>();
        resultat.put("content", Stream.concat(Stream.of(bloc(issue.texte())),
                issue.images().stream().map(ServeurMcpImpl::image)).toList());
        if (outil.nature().ecrit()) resultat.put("structuredContent", ecriture(issue.action()));
        resultat.put("isError", false);
        return resultat;
    }

    private static Map<String, Object> ecriture(ActionDto action) {
        return action == null
                ? Map.of("ecrit", false)
                : Map.of("ecrit", true, "action", action.id(), "titre", action.titre(), "lignes", action.lignes(),
                        "annulable", action.annulable() && !action.annulee());
    }

    private static Map<String, Object> echec(String texte) {
        return Map.of("content", texte(texte), "isError", true);
    }

    private static List<Map<String, Object>> texte(String texte) {
        return List.of(bloc(texte));
    }

    private static Map<String, Object> image(byte[] jpeg) {
        return Map.of("type", "image", "data", Base64.getEncoder().encodeToString(jpeg), "mimeType", "image/jpeg");
    }

    private static Map<String, Object> bloc(String texte) {
        return Map.of("type", "text", "text", texte);
    }

    private static Map<String, Object> listeDesDemandes() {
        return Map.of("prompts", Arrays.stream(DemandePrete.values())
                .map(demande -> Map.of("name", demande.nom(), "title", demande.titre(), "description",
                        demande.description(), "arguments",
                        demande.precisions().stream()
                                .map(p -> Map.of("name", p.nom(), "description", p.description(), "required", false))
                                .toList()))
                .toList());
    }

    private ReponseMcp demande(JsonNode id, JsonNode parametres, boolean actuelle) {
        Optional<DemandePrete> demande = DemandePrete.nommee(parametres.path("name").asString(""));
        if (demande.isEmpty()) return erreur(id, OK, PARAMETRES_INVALIDES, "Unknown prompt", null);
        Map<String, String> precisions = new LinkedHashMap<>();
        parametres.path("arguments").properties()
                .forEach(precision -> precisions.put(precision.getKey(), precision.getValue().asString("")));
        Map<String, Object> resultat = Map.of("description", demande.get().description(), "messages",
                List.of(Map.of("role", "user", "content", bloc(demande.get().texte(precisions)))));
        return resultat(id, actuelle ? signe(resultat) : resultat);
    }

    private static Map<String, Object> memorisable(Map<String, Object> resultat) {
        Map<String, Object> complet = new LinkedHashMap<>(resultat);
        complet.put("ttlMs", FRAICHEUR_MS);
        complet.put("cacheScope", "private");
        return complet;
    }

    private Map<String, Object> signe(Map<String, Object> resultat) {
        Map<String, Object> complet = new LinkedHashMap<>();
        complet.put("resultType", "complete");
        complet.putAll(resultat);
        complet.put("_meta", Map.of(IDENTITE_DU_SERVEUR, identite()));
        return complet;
    }

    private static ReponseMcp resultat(JsonNode id, Object resultat) {
        return new ReponseMcp(OK, enveloppe(id, "result", resultat));
    }

    private static ReponseMcp erreur(JsonNode id, int statut, int code, String message, Object details) {
        Map<String, Object> erreur = new LinkedHashMap<>();
        erreur.put("code", code);
        erreur.put("message", message);
        if (details != null) erreur.put("data", details);
        return new ReponseMcp(statut, enveloppe(id, "error", erreur));
    }

    private static Map<String, Object> enveloppe(JsonNode id, String cle, Object valeur) {
        Map<String, Object> reponse = new LinkedHashMap<>();
        reponse.put("jsonrpc", "2.0");
        reponse.put("id", id);
        reponse.put(cle, valeur);
        return reponse;
    }
}
