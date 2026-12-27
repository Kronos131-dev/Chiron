package com.kronos.chiron.video.service;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.model.Conteneur;
import lombok.extern.slf4j.Slf4j;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.util.FileSystemUtils;
import org.springframework.util.unit.DataSize;

import java.io.IOException;
import java.io.InputStream;
import java.io.OutputStream;
import java.io.UncheckedIOException;
import java.nio.channels.Channels;
import java.nio.channels.FileChannel;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardOpenOption;
import java.util.ArrayList;
import java.util.Arrays;
import java.util.List;
import java.util.stream.Stream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;
import static java.util.stream.Collectors.joining;

@Component
@Slf4j
public class DossierDesVideos {

    private static final String ENVOI = "envoi";
    private static final String VIDEO = "video";
    private static final String INSTANTS = "apercu.txt";
    private static final int TAMPON = 64 * 1024;

    private final Path racine;
    private final DataSize espaceReserve;

    public DossierDesVideos(@Value("${chiron.videos-dir:./uploads/videos}") String racine,
            @Value("${chiron.videos-espace-reserve:5GB}") DataSize espaceReserve) {
        this.racine = Path.of(racine).toAbsolutePath().normalize();
        this.espaceReserve = espaceReserve;
    }

    public Path envoi(Long numero) {
        return dossier(numero).resolve(ENVOI);
    }

    public Path video(Long numero) {
        return dossier(numero).resolve(VIDEO);
    }

    // WHY: PostgreSQL écrit sur le même disque. Le remplir de vidéos n'arrêterait pas l'envoi, il
    // arrêterait la base, donc toute l'application.
    public void exigerDeLaPlace(long taille) {
        try {
            Files.createDirectories(racine);
            if (Files.getFileStore(racine).getUsableSpace() - taille >= espaceReserve.toBytes()) return;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
        log.error("VIDEOS_DISQUE_PLEIN reserve={}", espaceReserve);
        throw serviceUnavailable("Le serveur n'a plus de place pour une vidéo.");
    }

    public long recus(Long numero) {
        return poids(envoi(numero));
    }

    public long poids(Path fichier) {
        try {
            return Files.exists(fichier) ? Files.size(fichier) : 0;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    // WHY: un morceau coupé par le réseau laisse ses premiers octets, qui sont bons : l'envoi reprend
    // après eux. Un morceau rejoué réécrit les mêmes octets à la même place, sans rien abîmer.
    public void ecrire(Long numero, long debut, long maximum, InputStream morceau) {
        try {
            Files.createDirectories(dossier(numero));
            try (FileChannel fichier = FileChannel.open(envoi(numero), StandardOpenOption.CREATE,
                    StandardOpenOption.WRITE)) {
                fichier.position(debut);
                copier(morceau, Channels.newOutputStream(fichier), maximum);
            }
        } catch (IOException e) {
            throw serviceUnavailable("L'envoi de la vidéo s'est interrompu.", e);
        }
    }

    private static void copier(InputStream source, OutputStream destination, long maximum) throws IOException {
        byte[] tampon = new byte[TAMPON];
        long reste = maximum;
        while (reste > 0) {
            int lus = source.read(tampon, 0, (int) Math.min(tampon.length, reste));
            if (lus < 0) return;
            destination.write(tampon, 0, lus);
            reste -= lus;
        }
    }

    public byte[] entete(Long numero) {
        try (InputStream fichier = Files.newInputStream(envoi(numero))) {
            return fichier.readNBytes(Conteneur.OCTETS_UTILES);
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public void garderApercu(Long numero, List<PlancheDto> planches) {
        try {
            for (int rang = 0; rang < planches.size(); rang++) {
                Files.write(planche(numero, rang), planches.get(rang).jpeg());
            }
            Files.write(dossier(numero).resolve(INSTANTS), planches.stream()
                    .map(p -> p.instants().stream().map(String::valueOf).collect(joining(" "))).toList());
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    public List<PlancheDto> lireApercu(Long numero) {
        try {
            List<String> lignes = Files.readAllLines(dossier(numero).resolve(INSTANTS));
            List<PlancheDto> planches = new ArrayList<>();
            for (int rang = 0; rang < lignes.size(); rang++) {
                planches.add(new PlancheDto(Files.readAllBytes(planche(numero, rang)),
                        Arrays.stream(lignes.get(rang).split(" ")).map(Double::valueOf).toList()));
            }
            return planches;
        } catch (IOException e) {
            throw new ChironTechnicalException("Aperçu de la vidéo " + numero + " illisible", e);
        }
    }

    public void effacerFichier(Path fichier) {
        try {
            Files.deleteIfExists(fichier);
        } catch (IOException e) {
            log.error("VIDEO_NON_EFFACEE fichier={}", fichier, e);
        }
    }

    public void effacer(Long numero) {
        try {
            FileSystemUtils.deleteRecursively(dossier(numero));
        } catch (IOException e) {
            log.error("VIDEO_NON_EFFACEE numero={}", numero, e);
        }
    }

    public List<Long> numeros() {
        if (!Files.isDirectory(racine)) return List.of();
        try (Stream<Path> dossiers = Files.list(racine)) {
            return dossiers.map(dossier -> dossier.getFileName().toString()).filter(nom -> nom.matches("\\d{1,18}"))
                    .map(Long::valueOf).toList();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private Path planche(Long numero, int rang) {
        return dossier(numero).resolve("apercu-" + (rang + 1) + ".jpg");
    }

    private Path dossier(Long numero) {
        return racine.resolve(String.valueOf(numero));
    }
}
