package com.kronos.chiron.mcp.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import com.kronos.chiron.core.configuration.AdresseSite;
import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import com.kronos.chiron.mcp.dto.AccesMcpDto;
import com.kronos.chiron.mcp.dto.AutorisationRequest;
import com.kronos.chiron.mcp.dto.ClientInscritDto;
import com.kronos.chiron.mcp.dto.ClientMcpDto;
import com.kronos.chiron.mcp.dto.CompteOuvert;
import com.kronos.chiron.mcp.dto.EchangeRequest;
import com.kronos.chiron.mcp.dto.InscriptionClientRequest;
import com.kronos.chiron.mcp.dto.JetonsDto;
import com.kronos.chiron.mcp.dto.RedirectionDto;
import com.kronos.chiron.mcp.model.AccesMcp;
import com.kronos.chiron.mcp.model.ClientMcp;
import com.kronos.chiron.mcp.persistence.AccesMcpRepository;
import com.kronos.chiron.mcp.persistence.ClientMcpRepository;
import com.kronos.chiron.mcp.service.AccesMcpService;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.util.UriComponentsBuilder;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.net.URI;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Base64;
import java.util.HashMap;
import java.util.HexFormat;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;

@Service
@Slf4j
public class AccesMcpServiceImpl implements AccesMcpService {

    private static final String PORTEE = "chiron";
    private static final String PORTEE_LECTURE = "chiron:lecture";
    private static final Duration DUREE_DU_CODE = Duration.ofMinutes(5);
    private static final Duration DUREE_DE_L_ACCES = Duration.ofHours(1);
    private static final Duration DUREE_DU_RENOUVELLEMENT = Duration.ofDays(90);
    private static final Duration TOLERANCE_DE_REPRISE = Duration.ofHours(1);
    private static final Duration PATIENCE_SANS_ACCES = Duration.ofDays(1);
    private static final Duration PRECISION_D_USAGE = Duration.ofMinutes(10);
    private static final int REDIRECTIONS_MAX = 10;
    private static final int LONGUEUR_MAX = 500;
    private static final int NOM_MAX = 120;
    private static final int OCTETS_D_UN_JETON = 32;
    private static final Set<String> MACHINE_LOCALE = Set.of("localhost", "127.0.0.1", "[::1]");
    private static final String SANS_SECRET = "none";
    private static final Set<String> AVEC_SECRET = Set.of("client_secret_post", "client_secret_basic");

    private final ClientMcpRepository clients;
    private final AccesMcpRepository acces;
    private final UtilisateurRepository utilisateurs;
    private final Clock clock;
    private final String emetteur;
    private final SecureRandom hasard = new SecureRandom();

    public AccesMcpServiceImpl(ClientMcpRepository clients, AccesMcpRepository acces,
            UtilisateurRepository utilisateurs, Clock clock, @Value("${chiron.frontend-url}") String adresse) {
        this.clients = clients;
        this.acces = acces;
        this.utilisateurs = utilisateurs;
        this.clock = clock;
        this.emetteur = AdresseSite.origine(adresse);
    }

    @Override
    public String emetteur() {
        return emetteur;
    }

    @Override
    public String ressource() {
        return emetteur + "/api/mcp";
    }

    @Override
    @Transactional
    public ClientInscritDto inscrire(InscriptionClientRequest demande) {
        List<String> redirections = demande.redirections();
        if (redirections == null || redirections.isEmpty() || redirections.size() > REDIRECTIONS_MAX
                || !redirections.stream().allMatch(this::estSure)) {
            throw badRequest("redirect_uris : une à dix adresses https, ou http sur la machine locale");
        }
        String authentification = demande.authentification() == null
                ? "client_secret_basic"
                : demande.authentification();
        boolean avecSecret = AVEC_SECRET.contains(authentification);
        if (!avecSecret && !SANS_SECRET.equals(authentification)) {
            throw badRequest("token_endpoint_auth_method non pris en charge");
        }
        LocalDateTime maintenant = LocalDateTime.now(clock);
        clients.oublierLesInutilises(maintenant.minus(PATIENCE_SANS_ACCES));

        String secret = avecSecret ? nouveauJeton() : null;
        ClientMcp client = clients.save(ClientMcp.builder()
                .id(nouveauJeton())
                .nom(nomPropre(demande.nom()))
                .redirections(String.join("\n", redirections))
                .secretHash(secret == null ? null : empreinte(secret))
                .creeLe(maintenant)
                .build());
        return new ClientInscritDto(client.getId(), secret, secret == null ? null : 0L,
                clock.instant().getEpochSecond(), client.getNom(), redirections,
                List.of("authorization_code", "refresh_token"), List.of("code"), authentification);
    }

    @Override
    @Transactional(readOnly = true)
    public ClientMcpDto presenter(String clientId, String redirection) {
        ClientMcp client = clientPour(clientId, redirection);
        return new ClientMcpDto(client.getNom(), URI.create(redirection).getHost());
    }

    @Override
    @Transactional
    public RedirectionDto repondre(String username, AutorisationRequest demande) {
        ClientMcp client = clientPour(demande.clientId(), demande.redirection());
        UriComponentsBuilder retour = UriComponentsBuilder.fromUriString(demande.redirection())
                .queryParam("iss", "{iss}");
        String etat = demande.etat();
        if (etat != null) retour.queryParam("state", "{state}");
        if (!demande.accordee()) {
            return versLeClient(retour.queryParam("error", "access_denied"), etat, null);
        }
        if (!"S256".equals(demande.methode())) throw badRequest("PKCE S256 est obligatoire");

        Utilisateur utilisateur = utilisateurs.findByUsername(username)
                .orElseThrow(() -> notFound("utilisateur", username));
        String code = nouveauJeton();
        LocalDateTime maintenant = LocalDateTime.now(clock);
        acces.save(AccesMcp.builder()
                .client(client)
                .utilisateur(utilisateur)
                .codeHash(empreinte(code))
                .codeDefi(demande.defi())
                .codeRedirection(demande.redirection())
                .codeExpireLe(maintenant.plus(DUREE_DU_CODE))
                .lectureSeule(demande.enLectureSeule())
                .creeLe(maintenant)
                .build());
        return versLeClient(retour.queryParam("code", "{code}"), etat, code);
    }

    @Override
    @Transactional
    public JetonsDto echanger(EchangeRequest demande) {
        ClientMcp client = demande.clientId() == null ? null : clients.findById(demande.clientId()).orElse(null);
        if (client == null || !secretCorrect(client, demande.clientSecret())) return JetonsDto.refus("invalid_client");
        return switch (demande.type() == null ? "" : demande.type()) {
            case "authorization_code" -> premierJeton(client, demande);
            case "refresh_token" -> jetonRenouvele(client, demande.renouvellement());
            default -> JetonsDto.refus("unsupported_grant_type");
        };
    }

    private JetonsDto premierJeton(ClientMcp client, EchangeRequest demande) {
        if (demande.code() == null || demande.verificateur() == null) return JetonsDto.refus("invalid_request");
        AccesMcp octroi = acces.findByCodeHash(empreinte(demande.code())).orElse(null);
        if (octroi == null) return JetonsDto.refus("invalid_grant");
        boolean valable = octroi.getCodeExpireLe().isAfter(LocalDateTime.now(clock))
                && octroi.getClient().getId().equals(client.getId())
                && octroi.getCodeRedirection().equals(demande.redirection())
                && memeTexte(octroi.getCodeDefi(), defiDe(demande.verificateur()));
        if (!valable) {
            acces.delete(octroi);
            return JetonsDto.refus("invalid_grant");
        }
        octroi.setCodeHash(null);
        octroi.setCodeDefi(null);
        octroi.setCodeRedirection(null);
        octroi.setCodeExpireLe(null);
        String renouvellement = nouveauJeton();
        octroi.setRenouvellementHash(empreinte(renouvellement));
        return delivrer(octroi, nouveauJeton(), renouvellement);
    }

    private JetonsDto jetonRenouvele(ClientMcp client, String renouvellement) {
        if (renouvellement == null) return JetonsDto.refus("invalid_request");
        String empreinte = empreinte(renouvellement);
        LocalDateTime maintenant = LocalDateTime.now(clock);
        AccesMcp octroi = acces.findByRenouvellementHash(empreinte)
                .or(() -> acces.findByRenouvellementPrecedentHash(empreinte)).orElse(null);
        if (octroi == null || !octroi.getClient().getId().equals(client.getId())
                || !octroi.getRenouvellementExpireLe().isAfter(maintenant)) {
            return JetonsDto.refus("invalid_grant");
        }
        if (!client.changeDeJeton()) return delivrer(octroi, nouveauJeton(), renouvellement);
        if (empreinte.equals(octroi.getRenouvellementHash())) {
            avancer(octroi, renouvellement, maintenant);
        } else if (octroi.getRenouveleLe().plus(TOLERANCE_DE_REPRISE).isBefore(maintenant)) {
            log.warn("MCP_JETON_REJOUE acces={}", octroi.getId());
            acces.delete(octroi);
            return JetonsDto.refus("invalid_grant");
        }
        return delivrer(octroi, tire(octroi, "acces", renouvellement), tire(octroi, "renouvellement", renouvellement));
    }

    private void avancer(AccesMcp octroi, String renouvellement, LocalDateTime maintenant) {
        if (octroi.getSelDeRotation() == null) octroi.setSelDeRotation(nouveauJeton());
        octroi.setRenouvellementPrecedentHash(octroi.getRenouvellementHash());
        octroi.setRenouvellementHash(empreinte(tire(octroi, "renouvellement", renouvellement)));
        octroi.setRenouveleLe(maintenant);
    }

    // WHY: une réponse se perd, ou deux fenêtres renouvellent ensemble. Tirer les jetons suivants du
    // précédent rend la même paire à chacune au lieu de les faire s'expulser. Le sel ne quitte pas le
    // serveur : un ancien jeton volé ne permet pas de calculer le suivant.
    private static String tire(AccesMcp octroi, String usage, String renouvellement) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(octroi.getSelDeRotation().getBytes(StandardCharsets.UTF_8), "HmacSHA256"));
            return Base64.getUrlEncoder().withoutPadding()
                    .encodeToString(mac.doFinal((usage + ":" + renouvellement).getBytes(StandardCharsets.UTF_8)));
        } catch (GeneralSecurityException e) {
            throw new ChironTechnicalException("HmacSHA256 est absent de cette JVM", e);
        }
    }

    private JetonsDto delivrer(AccesMcp octroi, String jeton, String renouvellement) {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        octroi.setAccesHash(empreinte(jeton));
        octroi.setAccesExpireLe(maintenant.plus(DUREE_DE_L_ACCES));
        octroi.setRenouvellementExpireLe(maintenant.plus(DUREE_DU_RENOUVELLEMENT));
        acces.save(octroi);
        return new JetonsDto(jeton, "Bearer", DUREE_DE_L_ACCES.toSeconds(), renouvellement,
                octroi.isLectureSeule() ? PORTEE_LECTURE : PORTEE, null);
    }

    @Override
    @Transactional
    public void revoquer(String jeton) {
        if (jeton == null) return;
        String empreinte = empreinte(jeton);
        acces.findByRenouvellementHash(empreinte).or(() -> acces.findByAccesHash(empreinte))
                .ifPresent(acces::delete);
    }

    @Override
    @Transactional
    public Optional<CompteOuvert> ouvrir(String jeton) {
        LocalDateTime maintenant = LocalDateTime.now(clock);
        Optional<AccesMcp> octroi = acces.findByAccesHash(empreinte(jeton))
                .filter(a -> a.getAccesExpireLe().isAfter(maintenant));
        octroi.filter(a -> a.getUtiliseLe() == null
                || a.getUtiliseLe().isBefore(maintenant.minus(PRECISION_D_USAGE)))
                .ifPresent(a -> a.setUtiliseLe(maintenant));
        return octroi.map(a -> new CompteOuvert(a.getUtilisateur().getId(), a.isLectureSeule()));
    }

    @Override
    @Transactional(readOnly = true)
    public List<AccesMcpDto> lister(String username) {
        return acces.findByUtilisateurUsernameAndRenouvellementHashNotNullOrderByCreeLeDesc(username).stream()
                .map(a -> new AccesMcpDto(a.getId(), a.getClient().getNom(), a.getCreeLe(), a.getUtiliseLe(),
                        a.isLectureSeule()))
                .toList();
    }

    @Override
    @Transactional
    public void supprimer(String username, Long id) {
        acces.delete(acces.findByIdAndUtilisateurUsername(id, username)
                .orElseThrow(() -> notFound("accès", id)));
    }

    private ClientMcp clientPour(String clientId, String redirection) {
        return clients.findById(clientId)
                .filter(client -> client.accepte(redirection))
                .orElseThrow(() -> badRequest("Application inconnue ou adresse de retour non déclarée"));
    }

    private RedirectionDto versLeClient(UriComponentsBuilder retour, String etat, String code) {
        Map<String, String> valeurs = new HashMap<>();
        valeurs.put("iss", emetteur);
        valeurs.put("state", etat);
        valeurs.put("code", code);
        return new RedirectionDto(retour.encode().buildAndExpand(valeurs).toUriString());
    }

    private boolean estSure(String adresse) {
        if (adresse == null || adresse.length() > LONGUEUR_MAX || adresse.contains("\n")) return false;
        try {
            URI uri = URI.create(adresse);
            if (uri.getHost() == null || uri.getFragment() != null || uri.getUserInfo() != null) return false;
            return "https".equals(uri.getScheme())
                    || "http".equals(uri.getScheme()) && MACHINE_LOCALE.contains(uri.getHost());
        } catch (IllegalArgumentException e) {
            return false;
        }
    }

    private static String nomPropre(String nom) {
        String propre = nom == null ? "" : nom.replaceAll("\\p{C}", " ").strip();
        if (propre.isEmpty()) return "Assistant";
        return propre.length() > NOM_MAX ? propre.substring(0, NOM_MAX) : propre;
    }

    private static boolean secretCorrect(ClientMcp client, String secret) {
        if (client.getSecretHash() == null) return true;
        return secret != null && memeTexte(client.getSecretHash(), empreinte(secret));
    }

    private static boolean memeTexte(String attendu, String recu) {
        return MessageDigest.isEqual(attendu.getBytes(StandardCharsets.UTF_8), recu.getBytes(StandardCharsets.UTF_8));
    }

    private String nouveauJeton() {
        byte[] octets = new byte[OCTETS_D_UN_JETON];
        hasard.nextBytes(octets);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }

    private static String defiDe(String verificateur) {
        return Base64.getUrlEncoder().withoutPadding().encodeToString(sha256(verificateur));
    }

    private static String empreinte(String texte) {
        return HexFormat.of().formatHex(sha256(texte));
    }

    private static byte[] sha256(String texte) {
        try {
            return MessageDigest.getInstance("SHA-256").digest(texte.getBytes(StandardCharsets.UTF_8));
        } catch (NoSuchAlgorithmException e) {
            throw new ChironTechnicalException("SHA-256 est absent de cette JVM", e);
        }
    }
}
