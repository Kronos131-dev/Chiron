package com.kronos.chiron.course;

import android.content.Context;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileInputStream;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

// WHY: Android peut tuer le processus à tout moment d'une sortie, sans prévenir, et le service
// s'arrête de lui-même quelques secondes après la fin. Dans les deux cas les points n'existaient
// plus nulle part. Ils partent donc sur le disque pendant la course. Chaque passage ajoute une
// ligne, l'état du moment et les seuls points nouveaux : réécrire la trace entière coûterait de
// plus en plus cher au fil des kilomètres.
final class Archive {

    private static final String FICHIER = "course-terminee.json";
    private static final String SEPARATEUR = "\n";
    private static final String POINTS = "points";
    private static final int TAMPON = 8192;

    private Archive() {}

    static boolean ajouter(Context context, JSONObject etat, JSONArray nouveauxPoints) {
        return ajouter(fichier(context), etat, nouveauxPoints);
    }

    static JSONObject lire(Context context) {
        return lire(fichier(context));
    }

    static void effacer(Context context) {
        effacer(fichier(context));
    }

    // WHY: le séparateur vient avant la ligne et non après. Une ligne coupée par la mort du
    // processus ou par un disque plein est ainsi refermée par la suivante, qui reste lisible.
    static boolean ajouter(File destination, JSONObject etat, JSONArray nouveauxPoints) {
        try (FileOutputStream sortie = new FileOutputStream(destination, true)) {
            etat.put(POINTS, nouveauxPoints);
            sortie.write((SEPARATEUR + etat).getBytes(StandardCharsets.UTF_8));
            return true;
        } catch (IOException | JSONException echec) {
            return false;
        }
    }

    static JSONObject lire(File source) {
        if (!source.exists()) return null;
        JSONObject dernierEtat = null;
        JSONArray points = new JSONArray();
        try {
            for (String ligne : contenu(source).split(SEPARATEUR)) {
                JSONObject passage = enJson(ligne);
                if (passage == null) continue;
                dernierEtat = passage;
                ajouterTous(points, passage.optJSONArray(POINTS));
            }
            if (dernierEtat != null) return dernierEtat.put(POINTS, points);
        } catch (IOException | JSONException illisible) {
            dernierEtat = null;
        }
        effacer(source);
        return null;
    }

    static void effacer(File source) {
        try {
            if (source.exists()) source.delete();
        } catch (SecurityException ignore) {}
    }

    private static String contenu(File source) throws IOException {
        try (FileInputStream entree = new FileInputStream(source)) {
            ByteArrayOutputStream accumule = new ByteArrayOutputStream();
            byte[] tampon = new byte[TAMPON];
            int lus;
            while ((lus = entree.read(tampon)) != -1) accumule.write(tampon, 0, lus);
            return accumule.toString(StandardCharsets.UTF_8.name());
        }
    }

    private static JSONObject enJson(String ligne) {
        try {
            return new JSONObject(ligne);
        } catch (JSONException incomplete) {
            return null;
        }
    }

    private static void ajouterTous(JSONArray accumules, JSONArray nouveaux) {
        if (nouveaux == null) return;
        for (int i = 0; i < nouveaux.length(); i++) accumules.put(nouveaux.opt(i));
    }

    private static File fichier(Context context) {
        return new File(context.getFilesDir(), FICHIER);
    }
}
