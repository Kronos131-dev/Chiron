package com.kronos.chiron.course;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertNull;
import static org.junit.Assert.assertTrue;

import java.io.File;
import java.io.FileOutputStream;
import java.io.IOException;
import java.nio.charset.StandardCharsets;
import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;
import org.junit.Before;
import org.junit.Rule;
import org.junit.Test;
import org.junit.rules.TemporaryFolder;

public class ArchiveTest {

    @Rule
    public final TemporaryFolder dossier = new TemporaryFolder();

    private File fichier;

    @Before
    public void choisirLeFichier() {
        fichier = new File(dossier.getRoot(), "course.json");
    }

    @Test
    public void lire_plusieursPassages_rendLeDernierEtatEtTousLesPoints() throws JSONException {
        assertTrue(Archive.ajouter(fichier, etat(20), points(1, 2)));
        assertTrue(Archive.ajouter(fichier, etat(40), points(3)));

        JSONObject lue = Archive.lire(fichier);

        assertEquals(40, lue.getInt("distanceM"));
        assertEquals("[1,2,3]", instants(lue));
    }

    @Test
    public void lire_processusTueEnPleineEcriture_gardeToutCeQuiPrecede() throws Exception {
        Archive.ajouter(fichier, etat(20), points(1, 2));
        couper("\n{\"distanceM\":40,\"points\":[{\"t\":3");

        assertEquals("[1,2]", instants(Archive.lire(fichier)));
    }

    @Test
    public void ajouter_apresUneLigneCoupee_resteLisible() throws Exception {
        Archive.ajouter(fichier, etat(20), points(1));
        couper("\n{\"distanceM\":40,\"poi");
        Archive.ajouter(fichier, etat(60), points(2, 3));

        JSONObject lue = Archive.lire(fichier);

        assertEquals(60, lue.getInt("distanceM"));
        assertEquals("[1,2,3]", instants(lue));
    }

    @Test
    public void lire_archiveDeLaVersionPrecedente_resteLisible() throws Exception {
        couper("{\"terminee\":true,\"distanceM\":20,\"points\":[{\"t\":1},{\"t\":2}]}");

        assertEquals("[1,2]", instants(Archive.lire(fichier)));
    }

    @Test
    public void lire_sansArchive_rendNull() {
        assertNull(Archive.lire(fichier));
    }

    @Test
    public void lire_fichierIllisible_rendNullEtLEfface() throws IOException {
        couper("pas du json");

        assertNull(Archive.lire(fichier));
        assertFalse(fichier.exists());
    }

    @Test
    public void ajouter_dossierAbsent_rendFaux() throws JSONException {
        File perdu = new File(dossier.getRoot(), "absent/course.json");

        assertFalse(Archive.ajouter(perdu, etat(20), points(1)));
    }

    private JSONObject etat(int distanceM) throws JSONException {
        return new JSONObject().put("distanceM", distanceM);
    }

    private JSONArray points(int... instants) throws JSONException {
        JSONArray points = new JSONArray();
        for (int t : instants) points.put(new JSONObject().put("t", t));
        return points;
    }

    private String instants(JSONObject archive) throws JSONException {
        JSONArray instants = new JSONArray();
        JSONArray points = archive.getJSONArray("points");
        for (int i = 0; i < points.length(); i++) instants.put(points.getJSONObject(i).getInt("t"));
        return instants.toString();
    }

    private void couper(String brut) throws IOException {
        try (FileOutputStream sortie = new FileOutputStream(fichier, true)) {
            sortie.write(brut.getBytes(StandardCharsets.UTF_8));
        }
    }
}
