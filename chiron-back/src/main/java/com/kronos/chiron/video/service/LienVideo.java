package com.kronos.chiron.video.service;

import com.kronos.chiron.core.configuration.AdresseSite;
import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.time.Clock;
import java.time.Duration;
import java.util.HexFormat;

@Component
public class LienVideo {

    public static final Duration VALIDITE = Duration.ofHours(1);

    private static final String ALGORITHME = "HmacSHA256";

    // WHY: une clé tirée à chaque démarrage n'a rien à garder ni à configurer. Un redémarrage périme les
    // liens en cours, qui ne vivaient de toute façon qu'une heure.
    private final SecretKeySpec cle;
    private final String origine;
    private final Clock clock;

    public LienVideo(@Value("${chiron.frontend-url:http://localhost:4200}") String adresse, Clock clock) {
        byte[] hasard = new byte[32];
        new SecureRandom().nextBytes(hasard);
        this.cle = new SecretKeySpec(hasard, ALGORITHME);
        this.origine = AdresseSite.origine(adresse);
        this.clock = clock;
    }

    // WHY: sans ngsw-bypass, le service worker d'Angular s'interpose et Safari refuse alors de lire une
    // vidéo par morceaux.
    public String relatif(Long numero) {
        long expire = clock.instant().plus(VALIDITE).getEpochSecond();
        return "/api/videos/fichier/" + numero + "?expire=" + expire + "&signature=" + signature(numero, expire)
                + "&ngsw-bypass=true";
    }

    public String complet(Long numero) {
        return origine + relatif(numero);
    }

    public boolean ouvre(Long numero, long expire, String signature) {
        return expire >= clock.instant().getEpochSecond()
                && MessageDigest.isEqual(octets(signature(numero, expire)), octets(signature));
    }

    private String signature(Long numero, long expire) {
        try {
            Mac mac = Mac.getInstance(ALGORITHME);
            mac.init(cle);
            return HexFormat.of().formatHex(mac.doFinal(octets(numero + "|" + expire)));
        } catch (GeneralSecurityException e) {
            throw new ChironTechnicalException("HMAC-SHA256 est toujours fourni par la JVM", e);
        }
    }

    private static byte[] octets(String texte) {
        return texte.getBytes(StandardCharsets.UTF_8);
    }
}
