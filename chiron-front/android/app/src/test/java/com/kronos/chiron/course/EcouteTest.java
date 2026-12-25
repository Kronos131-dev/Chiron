package com.kronos.chiron.course;

import static org.junit.Assert.assertEquals;
import static org.junit.Assert.assertFalse;
import static org.junit.Assert.assertTrue;
import static org.robolectric.Shadows.shadowOf;

import android.Manifest;
import android.app.Application;
import android.content.ComponentName;
import android.content.Intent;
import android.content.IntentFilter;
import android.os.Bundle;
import android.os.Looper;
import android.speech.RecognitionService;
import android.speech.SpeechRecognizer;
import java.util.ArrayList;
import java.util.List;
import org.junit.Before;
import org.junit.Test;
import org.junit.runner.RunWith;
import org.robolectric.RobolectricTestRunner;
import org.robolectric.RuntimeEnvironment;
import org.robolectric.annotation.Config;
import org.robolectric.annotation.Implementation;
import org.robolectric.annotation.Implements;
import org.robolectric.shadows.ShadowSpeechRecognizer;

@RunWith(RobolectricTestRunner.class)
@Config(sdk = 34, application = Application.class, manifest = Config.NONE)
public class EcouteTest {

    private final List<String> recus = new ArrayList<>();
    private Application application;
    private Ecoute ecoute;

    @Implements(SpeechRecognizer.class)
    public static class MoteurInterdit extends ShadowSpeechRecognizer {

        @Implementation
        protected void startListening(Intent intention) {
            throw new SecurityException("Not allowed to bind to service Intent");
        }
    }

    @Before
    public void preparer() {
        application = RuntimeEnvironment.getApplication();
        shadowOf(application).grantPermissions(Manifest.permission.RECORD_AUDIO);
        ComponentName moteur = new ComponentName("com.android.vocal", "Moteur");
        shadowOf(application.getPackageManager()).addServiceIfNotPresent(moteur);
        try {
            shadowOf(application.getPackageManager()).addIntentFilterForService(
                moteur,
                new IntentFilter(RecognitionService.SERVICE_INTERFACE)
            );
        } catch (Exception impossible) {
            throw new AssertionError(impossible);
        }
        ecoute = new Ecoute(
            application,
            "fr",
            new Ecoute.Ecouteur() {
                @Override
                public void transcription(String texte, boolean definitif) {
                    recus.add((definitif ? "final:" : "partiel:") + texte);
                }

                @Override
                public void echec(String raison) {
                    recus.add("echec:" + raison);
                }
            }
        );
    }

    @Test
    @Config(shadows = MoteurInterdit.class)
    public void un_refus_du_telephone_rend_un_echec_sans_fermer_l_application() {
        ecoute.demarrer();
        shadowOf(Looper.getMainLooper()).idle();

        assertEquals(List.of("echec:moteur"), recus);
        assertFalse(ecoute.active());
    }

    @Test
    public void la_phrase_entendue_est_rendue_puis_le_micro_se_ferme() {
        ecoute.demarrer();
        shadowOf(Looper.getMainLooper()).idle();
        assertTrue(ecoute.active());

        moteur().triggerOnResults(phrase("dix à quatre-vingts"));

        assertEquals(List.of("final:dix à quatre-vingts"), recus);
        assertFalse(ecoute.active());
    }

    @Test
    public void une_reponse_arrivee_apres_l_arret_est_ignoree() {
        ecoute.demarrer();
        shadowOf(Looper.getMainLooper()).idle();
        ShadowSpeechRecognizer ancien = moteur();
        ecoute.arreter();
        shadowOf(Looper.getMainLooper()).idle();

        ancien.triggerOnError(SpeechRecognizer.ERROR_CLIENT);

        assertEquals(List.of(), recus);
    }

    @Test
    public void un_depart_qui_suit_un_arret_ouvre_le_micro() {
        ecoute.arreter();
        ecoute.demarrer();
        shadowOf(Looper.getMainLooper()).idle();

        assertTrue(ecoute.active());
    }

    private static ShadowSpeechRecognizer moteur() {
        return shadowOf(ShadowSpeechRecognizer.getLatestSpeechRecognizer());
    }

    private static Bundle phrase(String texte) {
        Bundle resultats = new Bundle();
        resultats.putStringArrayList(
            SpeechRecognizer.RESULTS_RECOGNITION,
            new ArrayList<>(List.of(texte))
        );
        return resultats;
    }
}
