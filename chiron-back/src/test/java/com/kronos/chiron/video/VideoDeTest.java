package com.kronos.chiron.video;

import org.springframework.core.io.ClassPathResource;

import java.io.IOException;
import java.io.InputStream;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;

public final class VideoDeTest {

    public static final String LIEU = "+48.8577+002.2950/";

    private VideoDeTest() {
    }

    public static Path debout(Path dossier, int secondes) throws IOException, InterruptedException {
        Path couchee = dossier.resolve("couchee.mp4");
        Path debout = dossier.resolve("debout.mp4");
        ffmpeg(dossier, "-f", "lavfi", "-i", "testsrc=duration=" + secondes + ":size=320x180:rate=30", "-f", "lavfi",
                "-i", "sine=duration=" + secondes, "-c:v", "libx264", "-pix_fmt", "yuv420p", "-c:a", "aac", "-metadata",
                "location=" + LIEU, "-movflags", "use_metadata_tags", couchee.toString());
        ffmpeg(dossier, "-display_rotation", "90", "-i", couchee.toString(), "-c", "copy", "-movflags",
                "use_metadata_tags", debout.toString());
        return debout;
    }

    public static Path couchee(Path dossier, int secondes) throws IOException, InterruptedException {
        Path video = dossier.resolve("paysage.webm");
        ffmpeg(dossier, "-f", "lavfi", "-i", "testsrc=duration=" + secondes + ":size=320x180:rate=30", "-c:v", "libvpx",
                video.toString());
        return video;
    }

    private static void ffmpeg(Path dossier, String... arguments) throws IOException, InterruptedException {
        Path binaire = dossier.resolve("ffmpeg");
        if (!Files.exists(binaire)) {
            try (InputStream contenu = new ClassPathResource(
                    "ws/schild/jave/nativebin/ffmpeg-" + System.getProperty("os.arch")).getInputStream()) {
                Files.copy(contenu, binaire);
            }
            assertThat(binaire.toFile().setExecutable(true)).isTrue();
        }
        List<String> commande = new ArrayList<>(List.of(binaire.toString(), "-nostdin", "-v", "error", "-y"));
        commande.addAll(List.of(arguments));
        assertThat(new ProcessBuilder(commande).inheritIO().start().waitFor()).isZero();
    }
}
