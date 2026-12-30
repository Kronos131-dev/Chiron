package com.kronos.chiron.auth.service.impl;

import static com.kronos.chiron.core.exceptions.ErrorFactory.badRequest;
import static com.kronos.chiron.core.exceptions.ErrorFactory.conflict;
import static com.kronos.chiron.core.exceptions.ErrorFactory.notFound;

import com.kronos.chiron.auth.client.GoogleClient;
import com.kronos.chiron.auth.client.IdentiteGoogle;
import com.kronos.chiron.auth.dto.AuthenticationRequest;
import com.kronos.chiron.auth.dto.AuthenticationResponse;
import com.kronos.chiron.auth.dto.DepartGoogleDto;
import com.kronos.chiron.auth.dto.DepartGoogleRequest;
import com.kronos.chiron.auth.dto.InscriptionGoogleDto;
import com.kronos.chiron.auth.dto.InscriptionGoogleRequest;
import com.kronos.chiron.auth.dto.PreuveGoogleRequest;
import com.kronos.chiron.auth.dto.RattachementGoogleRequest;
import com.kronos.chiron.auth.dto.RetourGoogleDto;
import com.kronos.chiron.auth.dto.SessionGoogleDto;
import com.kronos.chiron.auth.service.AuthenticationService;
import com.kronos.chiron.auth.service.ConnexionGoogleService;
import com.kronos.chiron.auth.service.RegistreGoogle;
import com.kronos.chiron.auth.service.SecretUrl;
import com.kronos.chiron.core.configuration.AdresseSite;
import com.kronos.chiron.core.security.AdminRule;
import com.kronos.chiron.programme.service.SeanceDEssaiService;
import com.kronos.chiron.security.JwtService;
import com.kronos.chiron.utilisateur.model.Pseudo;
import com.kronos.chiron.utilisateur.model.Utilisateur;
import com.kronos.chiron.utilisateur.persistence.UtilisateurRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.ErrorResponseException;

import java.util.List;
import java.util.Optional;
import java.util.stream.IntStream;
import java.util.stream.Stream;

@Service
@RequiredArgsConstructor
@Slf4j
public class ConnexionGoogleServiceImpl implements ConnexionGoogleService {

    private static final String ECRAN = "connexion-google";
    private static final String PSEUDO_PAR_DEFAUT = "Athlete";
    private static final int ESSAIS_DE_PSEUDO = 100;

    private final GoogleClient google;
    private final RegistreGoogle registre;
    private final UtilisateurRepository utilisateurs;
    private final AuthenticationService authentification;
    private final JwtService jwtService;
    private final SeanceDEssaiService seanceDEssai;
    @Value("${chiron.frontend-url}")
    private String frontendUrl;

    @Override
    public DepartGoogleDto partir(DepartGoogleRequest demande) {
        String verificateurPkce = SecretUrl.nouveau();
        String etat = registre.ouvrir(demande.defi(), demande.natif(), verificateurPkce);
        return new DepartGoogleDto(google.adresseDeConnexion(etat, SecretUrl.defi(verificateurPkce)));
    }

    @Override
    public RetourGoogleDto revenir(String code, String etat, String erreur) {
        return registre.retrouver(etat)
                .map(depart -> depart.retour().obtenir(() -> conclure(depart, code, erreur)))
                .orElseGet(() -> retour(false, "erreur=expiree"));
    }

    private RetourGoogleDto conclure(RegistreGoogle.Depart depart, String code, String erreur) {
        if (erreur != null || code == null) {
            return retour(depart.natif(), "erreur=refus");
        }
        try {
            IdentiteGoogle identite = google.identifier(code, depart.verificateurPkce());
            return retour(depart.natif(), "code=" + registre.prouver(depart, identite));
        } catch (ErrorResponseException e) {
            log.warn("CONNEXION_GOOGLE_ECHEC : {}", e.getBody().getDetail(), e);
            return retour(depart.natif(), "erreur=echec");
        }
    }

    private RetourGoogleDto retour(boolean natif, String parametres) {
        String base = natif ? "chiron://" : AdresseSite.origine(frontendUrl) + "/";
        return new RetourGoogleDto(base + ECRAN + "?" + parametres, natif);
    }

    @Transactional(readOnly = true)
    @Override
    public SessionGoogleDto ouvrirSession(PreuveGoogleRequest preuve) {
        IdentiteGoogle identite = identite(preuve);
        Optional<Utilisateur> connu = utilisateurs.findByGoogleId(identite.id());
        if (connu.isPresent()) {
            registre.fermer(preuve.code());
            return SessionGoogleDto.ouverte(jwtService.generateToken(connu.get()));
        }
        List<Utilisateur> memeAdresse = utilisateurs.findAllByEmailIgnoreCase(identite.email());
        return SessionGoogleDto.aInscrire(new InscriptionGoogleDto(identite.email(), pseudoLibre(identite),
                !memeAdresse.isEmpty(), pseudoExistant(identite, memeAdresse)));
    }

    @Transactional
    @Override
    public AuthenticationResponse inscrire(InscriptionGoogleRequest demande) {
        IdentiteGoogle identite = identite(demande.preuve());
        String pseudo = Pseudo.exiger(demande.username());
        refuserSiDejaLie(identite);
        if (AdminRule.isOwnerUsername(pseudo) || utilisateurs.existsByUsernameIgnoreCase(pseudo)) {
            throw conflict("Ce pseudo est déjà pris");
        }
        // WHY: Chiron n'a jamais vérifié les adresses saisies à la main. Relier d'office sur l'email
        // livrerait le compte Google à quiconque s'est inscrit avant avec cette adresse.
        if (utilisateurs.existsByEmailIgnoreCase(identite.email())) {
            throw conflict("Un compte Chiron utilise déjà cette adresse email");
        }
        Utilisateur nouveau = utilisateurs.save(Utilisateur.builder()
                .username(pseudo)
                .email(identite.emailVerifie() ? identite.email() : null)
                .prenom(identite.prenom())
                .nom(identite.nom())
                .googleId(identite.id())
                .googleEmail(identite.email())
                .build());
        seanceDEssai.offrir(nouveau);
        registre.fermer(demande.preuve().code());
        return new AuthenticationResponse(jwtService.generateToken(nouveau));
    }

    @Transactional
    @Override
    public AuthenticationResponse rattacher(RattachementGoogleRequest demande) {
        IdentiteGoogle identite = identite(demande.preuve());
        AuthenticationResponse session = authentification
                .authenticate(new AuthenticationRequest(demande.username(), demande.password()));
        rattacherLeCompte(authentification.pseudoDe(demande.username()), identite);
        registre.fermer(demande.preuve().code());
        return session;
    }

    @Transactional
    @Override
    public void lier(String username, PreuveGoogleRequest preuve) {
        rattacherLeCompte(username, identite(preuve));
        registre.fermer(preuve.code());
    }

    @Transactional
    @Override
    public void delier(String username) {
        Utilisateur utilisateur = utilisateur(username);
        if (utilisateur.getPassword() == null) {
            throw conflict("Crée d'abord un mot de passe, sinon tu ne pourras plus te connecter");
        }
        utilisateur.setGoogleId(null);
        utilisateur.setGoogleEmail(null);
        utilisateurs.save(utilisateur);
    }

    private void rattacherLeCompte(String username, IdentiteGoogle identite) {
        Utilisateur utilisateur = utilisateur(username);
        if (identite.id().equals(utilisateur.getGoogleId())) return;
        if (utilisateur.getGoogleId() != null) {
            throw conflict("Ce compte Chiron est déjà lié à un autre compte Google");
        }
        refuserSiDejaLie(identite);
        utilisateur.setGoogleId(identite.id());
        utilisateur.setGoogleEmail(identite.email());
        utilisateurs.save(utilisateur);
    }

    private void refuserSiDejaLie(IdentiteGoogle identite) {
        if (utilisateurs.findByGoogleId(identite.id()).isPresent()) {
            throw conflict("Ce compte Google est déjà lié à un autre compte Chiron");
        }
    }

    private IdentiteGoogle identite(PreuveGoogleRequest preuve) {
        return registre.identite(preuve.code(), preuve.verificateur())
                .orElseThrow(() -> badRequest("Cette connexion Google a expiré. Recommence."));
    }

    private Utilisateur utilisateur(String username) {
        return utilisateurs.findByUsername(username).orElseThrow(() -> notFound("Utilisateur introuvable"));
    }

    private String pseudoExistant(IdentiteGoogle identite, List<Utilisateur> memeAdresse) {
        return identite.emailVerifie() && memeAdresse.size() == 1 ? memeAdresse.getFirst().getUsername() : null;
    }

    private String pseudoLibre(IdentiteGoogle identite) {
        String souhait = identite.prenom() != null ? identite.prenom() : PSEUDO_PAR_DEFAUT;
        String nettoye = souhait.replaceAll("[^\\p{L}\\p{N}._-]", "");
        String base = nettoye.isEmpty() ? PSEUDO_PAR_DEFAUT : nettoye;
        return Stream.concat(Stream.of(base), IntStream.range(2, ESSAIS_DE_PSEUDO).mapToObj(rang -> base + rang))
                .filter(pseudo -> !AdminRule.isOwnerUsername(pseudo)
                        && !utilisateurs.existsByUsernameIgnoreCase(pseudo))
                .findFirst()
                .orElse("");
    }
}
