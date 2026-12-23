package com.kronos.chiron.exercice.service;

import static org.assertj.core.api.Assertions.assertThat;

import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import javax.imageio.ImageIO;
import org.junit.jupiter.api.Test;

class MiniatureTest {

    private static byte[] jpeg(int largeur, int hauteur) throws IOException {
        ByteArrayOutputStream sortie = new ByteArrayOutputStream();
        ImageIO.write(new BufferedImage(largeur, hauteur, BufferedImage.TYPE_INT_RGB), "jpg", sortie);
        return sortie.toByteArray();
    }

    @Test
    void reduire_grandePhoto_respecteLaLargeurEtLesProportions() throws IOException {
        BufferedImage reduite = ImageIO.read(new ByteArrayInputStream(Miniature.reduire(jpeg(850, 567), 240)));

        assertThat(reduite.getWidth()).isEqualTo(240);
        assertThat(reduite.getHeight()).isBetween(158, 162);
    }

    @Test
    void reduire_photoDejaPetite_laRendTelleQuelle() throws IOException {
        byte[] petite = jpeg(200, 100);

        assertThat(Miniature.reduire(petite, 240)).isSameAs(petite);
    }

    @Test
    void reduire_donneesIllisibles_lesRendTellesQuelles() {
        byte[] illisible = {1, 2, 3};

        assertThat(Miniature.reduire(illisible, 240)).isSameAs(illisible);
    }
}
