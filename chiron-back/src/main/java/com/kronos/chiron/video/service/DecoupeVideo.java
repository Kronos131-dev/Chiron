package com.kronos.chiron.video.service;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import com.kronos.chiron.video.dto.PlancheDto;
import com.kronos.chiron.video.model.Conteneur;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;
import org.springframework.util.FileSystemUtils;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.StandardCopyOption;
import java.time.Duration;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.Semaphore;
import java.util.concurrent.TimeUnit;
import java.util.regex.MatchResult;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import java.util.stream.Stream;

import static com.kronos.chiron.core.exceptions.ErrorFactory.serviceUnavailable;
import static com.kronos.chiron.core.exceptions.ErrorFactory.unprocessableEntity;

@Component
@Slf4j
public class DecoupeVideo {

    public static final int PLANCHES_MAX = 2;

    private static final String ILLISIBLE = "Cette vidéo n'a pas pu être lue.";
    private static final String TROP_LONGUE = "Ce passage est trop long à découper : demande-le plus court.";
    private static final String BINAIRE = "ws/schild/jave/nativebin/ffmpeg-" + System.getProperty("os.arch");
    private static final String POLICE = "org/apache/pdfbox/resources/ttf/LiberationSans-Regular.ttf";
    private static final String PIXELS_MAX = String.valueOf(4096 * 2304);
    private static final int JOURNAL_MAX = 2 * 1024 * 1024;
    private static final int PLANCHE_POIDS_MAX = 350 * 1024;
    private static final List<Integer> QUALITES_ALLEGEES = List.of(8, 14, 24);
    private static final double VIDEO_LONGUE_S = 60;

    private static final Pattern DUREE = Pattern.compile("Duration: (\\d+):(\\d\\d):(\\d\\d)\\.(\\d\\d)");
    private static final Pattern DIMENSIONS = Pattern.compile("Video: .*? (\\d{2,5})x(\\d{2,5})");
    private static final Pattern ROTATION = Pattern.compile("rotation of (-?\\d+)");
    private static final Pattern INSTANT = Pattern.compile("pts_time:(\\d+(?:\\.\\d+)?)");

    // WHY: une 4K occupe 230 Mo et un cœur entier. Deux à la fois ne tiendraient pas à côté de la JVM
    // dans la mémoire du conteneur, et le noyau tuerait l'une ou l'autre.
    private final Semaphore unSeulALaFois = new Semaphore(1, true);
    private Outils outils;

    public record Mesure(long dureeMs, boolean portrait) {
    }

    @RequiredArgsConstructor
    public enum Rythme {
        EN_FOND(Duration.ofMinutes(10), Duration.ofMinutes(4)), EN_DIRECT(Duration.ofSeconds(40),
                Duration.ofSeconds(75));

        private final Duration attente;
        private final Duration travail;
    }

    private record Outils(Path ffmpeg, Path police) {
    }

    private record Grille(int colonnes, int lignes, int largeur, int hauteur) {

        static final Grille PORTRAIT = new Grille(4, 2, 388, 776);
        static final Grille PAYSAGE = new Grille(3, 3, 520, 520);

        int images() {
            return colonnes * lignes;
        }
    }

    public boolean disponible() {
        return new ClassPathResource(BINAIRE).exists();
    }

    // WHY: le téléphone inscrit la position GPS dans le fichier. Sans copie des métadonnées, elle ne
    // quitte jamais le dossier d'envoi : ni la vidéo gardée ni le lien donné à un assistant ne la portent.
    public void recopier(Path source, Path destination, Conteneur conteneur) {
        List<String> commande = lecture(conteneur, source);
        commande.addAll(List.of("-map", "0:v:0", "-map", "0:a:0?", "-c", "copy", "-map_metadata", "-1",
                "-map_chapters", "-1"));
        if (conteneur == Conteneur.MP4) commande.addAll(List.of("-movflags", "+faststart"));
        commande.addAll(List.of("-f", conteneur.getEcrivain(), destination.toString()));
        lancer(commande, Rythme.EN_FOND);
    }

    public Mesure mesurer(Path video, Conteneur conteneur, Rythme rythme) {
        List<String> commande = lecture(conteneur, video);
        commande.addAll(List.of("-map", "0:v:0", "-c", "copy", "-frames:v", "1", "-f", "null", "-"));
        return mesure(lancer(commande, rythme));
    }

    static Mesure mesure(String journal) {
        Matcher duree = DUREE.matcher(journal);
        Matcher dimensions = DIMENSIONS.matcher(journal);
        if (!duree.find() || !dimensions.find()) throw unprocessableEntity(ILLISIBLE);
        long ms = Duration.ofHours(entier(duree, 1)).plusMinutes(entier(duree, 2)).plusSeconds(entier(duree, 3))
                .plusMillis(entier(duree, 4) * 10L).toMillis();
        if (ms == 0) throw unprocessableEntity(ILLISIBLE);
        boolean debout = entier(dimensions, 2) > entier(dimensions, 1);
        Matcher rotation = ROTATION.matcher(journal);
        boolean couchee = rotation.find() && Math.abs(entier(rotation, 1)) % 180 == 90;
        return new Mesure(ms, debout != couchee);
    }

    private static int entier(MatchResult trouve, int groupe) {
        return Integer.parseInt(trouve.group(groupe));
    }

    public List<PlancheDto> planches(Path video, Conteneur conteneur, double depuis, double duree, Rythme rythme) {
        Path atelier = atelier();
        try {
            Mesure mesure = mesurer(video, conteneur, rythme);
            Grille grille = mesure.portrait() ? Grille.PORTRAIT : Grille.PAYSAGE;
            String journal = lancer(decoupage(video, conteneur, depuis, duree, grille, atelier), rythme);
            List<Double> instants = INSTANT.matcher(journal).results()
                    .map(trouve -> centieme(Double.parseDouble(trouve.group(1)) + depuis)).toList();
            List<PlancheDto> planches = new ArrayList<>();
            for (int rang = 0; rang < PLANCHES_MAX; rang++) {
                Path image = atelier.resolve((rang + 1) + ".jpg");
                int debut = rang * grille.images();
                if (!Files.exists(image) || debut >= instants.size()) break;
                planches.add(new PlancheDto(allegee(image, rythme),
                        instants.subList(debut, Math.min(debut + grille.images(), instants.size()))));
            }
            if (planches.isEmpty()) throw unprocessableEntity(ILLISIBLE);
            return planches;
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        } finally {
            ranger(atelier);
        }
    }

    private List<String> decoupage(Path video, Conteneur conteneur, double depuis, double duree, Grille grille,
            Path atelier) {
        List<String> commande = new ArrayList<>(List.of("-ss", secondes(depuis), "-t", secondes(duree)));
        // WHY: décoder chaque image d'une vidéo de plusieurs minutes prendrait des minutes. Les images clés
        // suffisent à un aperçu : un téléphone en pose une par seconde environ.
        if (duree > VIDEO_LONGUE_S) commande.addAll(List.of("-skip_frame", "nokey"));
        commande.addAll(lecture(conteneur, video));
        String filtre = "select='gte(t-start_t,selected_n*" + secondes(duree / (PLANCHES_MAX * grille.images())) + ")',"
                + "scale=" + grille.largeur() + ":" + grille.hauteur()
                + ":force_original_aspect_ratio=decrease:force_divisible_by=2,"
                + "drawtext=fontfile=" + outils().police() + ":text='" + horloge(depuis) + "'"
                + ":fontsize=32:fontcolor=white:box=1:boxcolor=black@0.6:boxborderw=6:x=10:y=10,"
                + "showinfo=checksum=0,tile=" + grille.colonnes() + "x" + grille.lignes() + ":padding=4";
        commande.addAll(List.of("-an", "-sn", "-dn", "-vf", filtre, "-fps_mode", "passthrough", "-frames:v",
                String.valueOf(PLANCHES_MAX), "-threads", "1", "-q:v", "3", atelier.resolve("%d.jpg").toString()));
        return commande;
    }

    private static String horloge(double depuis) {
        String centiemes = "trunc((t+" + secondes(depuis) + ")*100+0.05)";
        return "%{eif\\:trunc(" + centiemes + "/100)\\:d}.%{eif\\:mod(" + centiemes + ",100)\\:d\\:2} s";
    }

    private static double centieme(double instant) {
        return Math.floor(instant * 100 + 0.05) / 100;
    }

    private static String secondes(double valeur) {
        return String.format(Locale.ROOT, "%.4f", valeur);
    }

    private byte[] allegee(Path image, Rythme rythme) throws IOException {
        Path retenue = image;
        for (int qualite : QUALITES_ALLEGEES) {
            if (Files.size(retenue) <= PLANCHE_POIDS_MAX) break;
            retenue = image.resolveSibling("allegee-" + qualite + ".jpg");
            lancer(List.of("-i", image.toString(), "-q:v", String.valueOf(qualite), retenue.toString()), rythme);
        }
        return Files.readAllBytes(retenue);
    }

    // WHY: le format est imposé et seuls les fichiers locaux sont permis. Un fichier piégé se ferait
    // sinon passer pour une liste de lecture, et ffmpeg irait chercher les adresses qu'elle contient.
    private static List<String> lecture(Conteneur conteneur, Path source) {
        return new ArrayList<>(List.of("-threads", "1", "-max_pixels", PIXELS_MAX, "-protocol_whitelist", "file", "-f",
                conteneur.getLecteur(), "-i", source.toString()));
    }

    private String lancer(List<String> arguments, Rythme rythme) {
        List<String> commande = Stream.concat(Stream.of(outils().ffmpeg().toString(), "-nostdin", "-hide_banner",
                "-nostats", "-y", "-filter_threads", "1"), arguments.stream()).toList();
        try {
            if (!unSeulALaFois.tryAcquire(rythme.attente.toMillis(), TimeUnit.MILLISECONDS)) {
                throw serviceUnavailable("Une autre vidéo est en cours de découpe : réessaie dans une minute.");
            }
            try {
                return executer(commande, rythme.travail);
            } finally {
                unSeulALaFois.release();
            }
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
            throw serviceUnavailable("La découpe de la vidéo a été interrompue.", e);
        } catch (IOException e) {
            throw new ChironTechnicalException("ffmpeg ne démarre pas", e);
        }
    }

    private static String executer(List<String> commande, Duration delai) throws IOException, InterruptedException {
        Path journal = Files.createTempFile("chiron-ffmpeg", ".log");
        Process ffmpeg = null;
        try {
            ffmpeg = new ProcessBuilder(commande).redirectErrorStream(true).redirectOutput(journal.toFile()).start();
            if (!ffmpeg.waitFor(delai)) throw unprocessableEntity(TROP_LONGUE);
            String sortie = lire(journal);
            if (ffmpeg.exitValue() != 0) {
                log.warn("FFMPEG_ECHEC code={} fin={}", ffmpeg.exitValue(),
                        sortie.substring(Math.max(0, sortie.length() - 600)));
                throw unprocessableEntity(ILLISIBLE);
            }
            return sortie;
        } finally {
            if (ffmpeg != null) ffmpeg.destroyForcibly();
            Files.deleteIfExists(journal);
        }
    }

    private static String lire(Path journal) throws IOException {
        try (InputStream flux = Files.newInputStream(journal)) {
            return new String(flux.readNBytes(JOURNAL_MAX), StandardCharsets.ISO_8859_1);
        }
    }

    private static Path atelier() {
        try {
            return Files.createTempDirectory("chiron-planches");
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    private static void ranger(Path atelier) {
        try {
            FileSystemUtils.deleteRecursively(atelier);
        } catch (IOException e) {
            log.warn("ATELIER_NON_EFFACE dossier={}", atelier, e);
        }
    }

    private synchronized Outils outils() {
        if (outils == null) {
            Path dossier = Path.of(System.getProperty("java.io.tmpdir"), "chiron-ffmpeg");
            outils = new Outils(installer(BINAIRE, dossier.resolve("ffmpeg")),
                    installer(POLICE, dossier.resolve("police.ttf")));
        }
        return outils;
    }

    // WHY: le nom est fixe pour que les redémarrages ne laissent pas un exemplaire de 60 Mo chacun, et le
    // fichier est recopié à chaque fois : on n'exécute jamais un binaire trouvé là.
    private static Path installer(String ressource, Path destination) {
        try (InputStream contenu = new ClassPathResource(ressource).getInputStream()) {
            Files.createDirectories(destination.getParent());
            Path provisoire = Files.createTempFile(destination.getParent(), "installation", null);
            Files.copy(contenu, provisoire, StandardCopyOption.REPLACE_EXISTING);
            if (!provisoire.toFile().setExecutable(true)) throw new IOException("droit d'exécution refusé");
            return Files.move(provisoire, destination, StandardCopyOption.REPLACE_EXISTING,
                    StandardCopyOption.ATOMIC_MOVE);
        } catch (IOException e) {
            throw new ChironTechnicalException("Installation impossible : " + ressource, e);
        }
    }
}
