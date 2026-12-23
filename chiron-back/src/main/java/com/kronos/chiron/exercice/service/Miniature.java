package com.kronos.chiron.exercice.service;

import com.kronos.chiron.core.exceptions.ChironTechnicalException;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import javax.imageio.ImageIO;

public final class Miniature {

    private Miniature() {
    }

    public static byte[] reduire(byte[] jpeg, int largeur) {
        try {
            BufferedImage image = ImageIO.read(new ByteArrayInputStream(jpeg));
            if (image == null || image.getWidth() <= largeur) return jpeg;
            ByteArrayOutputStream sortie = new ByteArrayOutputStream();
            ImageIO.write(redimensionner(image, largeur), "jpg", sortie);
            return sortie.toByteArray();
        } catch (IOException e) {
            throw new ChironTechnicalException("Réduction d'une photo d'exercice impossible", e);
        }
    }

    private static BufferedImage redimensionner(BufferedImage source, int largeur) {
        BufferedImage courante = source;
        while (courante.getWidth() / 2 >= largeur) {
            courante = dessiner(courante, courante.getWidth() / 2);
        }
        return courante.getWidth() == largeur ? courante : dessiner(courante, largeur);
    }

    private static BufferedImage dessiner(BufferedImage source, int largeur) {
        int hauteur = Math.max(1, Math.round((float) source.getHeight() * largeur / source.getWidth()));
        BufferedImage cible = new BufferedImage(largeur, hauteur, BufferedImage.TYPE_INT_RGB);
        Graphics2D dessin = cible.createGraphics();
        dessin.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
        dessin.drawImage(source, 0, 0, largeur, hauteur, null);
        dessin.dispose();
        return cible;
    }
}
