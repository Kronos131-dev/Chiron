package com.kronos.chiron.auth.service;

import com.kronos.chiron.auth.client.IdentiteGoogle;
import com.kronos.chiron.auth.dto.RetourGoogleDto;
import com.kronos.chiron.core.security.ReponseUnique;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Component;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.Optional;

@Component
@RequiredArgsConstructor
public class RegistreGoogle {

    private static final Duration DUREE = Duration.ofMinutes(15);
    private static final int PLACES = 5_000;

    public record Depart(String defi, boolean natif, String verificateurPkce, Instant creeLe,
            ReponseUnique<RetourGoogleDto> retour) {
    }

    private record Preuve(String defi, IdentiteGoogle identite, Instant creeLe) {
    }

    private final Clock clock;
    private final Map<String, Depart> departs = borne();
    private final Map<String, Preuve> preuves = borne();

    public synchronized String ouvrir(String defi, boolean natif, String verificateurPkce) {
        String etat = SecretUrl.nouveau();
        departs.put(etat, new Depart(defi, natif, verificateurPkce, clock.instant(), new ReponseUnique<>()));
        return etat;
    }

    public synchronized Optional<Depart> retrouver(String etat) {
        return Optional.ofNullable(etat).map(departs::get).filter(depart -> encoreValable(depart.creeLe()));
    }

    public synchronized String prouver(Depart depart, IdentiteGoogle identite) {
        String code = SecretUrl.nouveau();
        preuves.put(code, new Preuve(depart.defi(), identite, clock.instant()));
        return code;
    }

    // WHY: le code revient par une adresse que l'historique, un autre onglet ou une autre application
    // peuvent voir. Seul l'appareil qui a lancé la connexion détient le vérificateur : sans lui, faire
    // ouvrir un lien Google piégé à quelqu'un suffirait pour entrer dans son compte.
    public synchronized Optional<IdentiteGoogle> identite(String code, String verificateur) {
        return Optional.ofNullable(preuves.get(code))
                .filter(preuve -> encoreValable(preuve.creeLe()))
                .filter(preuve -> memeTexte(preuve.defi(), SecretUrl.defi(verificateur)))
                .map(Preuve::identite);
    }

    public synchronized void fermer(String code) {
        preuves.remove(code);
    }

    private boolean encoreValable(Instant creeLe) {
        return creeLe.plus(DUREE).isAfter(clock.instant());
    }

    private static boolean memeTexte(String attendu, String recu) {
        return MessageDigest.isEqual(attendu.getBytes(StandardCharsets.UTF_8),
                recu.getBytes(StandardCharsets.UTF_8));
    }

    private static <T> Map<String, T> borne() {
        return new LinkedHashMap<>() {
            @Override
            protected boolean removeEldestEntry(Map.Entry<String, T> plusAncien) {
                return size() > PLACES;
            }
        };
    }
}
