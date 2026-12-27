package com.kronos.chiron.video.model;

import lombok.Getter;
import lombok.RequiredArgsConstructor;

import java.nio.charset.StandardCharsets;
import java.util.Arrays;
import java.util.Optional;

@Getter
@RequiredArgsConstructor
public enum Conteneur {

    MP4("video/mp4", "mov", "mp4"), WEBM("video/webm", "matroska", "webm");

    public static final int OCTETS_UTILES = 12;

    private static final byte[] BOITE_FTYP = "ftyp".getBytes(StandardCharsets.US_ASCII);
    private static final int DEBUT_FTYP = 4;
    private static final byte[] ENTETE_EBML = {0x1A, 0x45, (byte) 0xDF, (byte) 0xA3};

    private final String typeMime;
    private final String lecteur;
    private final String ecrivain;

    public static Optional<Conteneur> reconnaitre(byte[] entete) {
        if (porte(entete, DEBUT_FTYP, BOITE_FTYP)) return Optional.of(MP4);
        return porte(entete, 0, ENTETE_EBML) ? Optional.of(WEBM) : Optional.empty();
    }

    private static boolean porte(byte[] entete, int debut, byte[] signature) {
        int fin = debut + signature.length;
        return entete.length >= fin && Arrays.equals(entete, debut, fin, signature, 0, signature.length);
    }
}
