package com.kronos.chiron.auth.service;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.security.SecureRandom;
import java.util.Base64;

public final class SecretUrl {

    private static final SecureRandom HASARD = new SecureRandom();
    private static final int OCTETS = 32;

    private SecretUrl() {
    }

    public static String nouveau() {
        byte[] octets = new byte[OCTETS];
        HASARD.nextBytes(octets);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(octets);
    }

    public static String defi(String verificateur) {
        try {
            byte[] empreinte = MessageDigest.getInstance("SHA-256")
                    .digest(verificateur.getBytes(StandardCharsets.US_ASCII));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(empreinte);
        } catch (NoSuchAlgorithmException e) {
            throw new ChironTechnicalException("SHA-256 est indisponible.", e);
        }
    }
}
