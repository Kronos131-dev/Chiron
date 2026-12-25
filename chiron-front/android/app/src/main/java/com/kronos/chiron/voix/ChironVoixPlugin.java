package com.kronos.chiron.voix;

import android.Manifest;
import android.speech.SpeechRecognizer;
import com.getcapacitor.JSObject;
import com.getcapacitor.PermissionState;
import com.getcapacitor.Plugin;
import com.getcapacitor.PluginCall;
import com.getcapacitor.PluginMethod;
import com.getcapacitor.annotation.CapacitorPlugin;
import com.getcapacitor.annotation.Permission;
import com.getcapacitor.annotation.PermissionCallback;
import com.kronos.chiron.course.Ecoute;

// WHY: webkitSpeechRecognition n'existe pas dans la WebView Android. Sans ce pont, le micro du
// Chat — la façon principale de logger une série à la voix — est mort dans l'application
// installée, alors qu'il fonctionne dans le navigateur.
@CapacitorPlugin(
    name = "ChironVoix",
    permissions = {
        @Permission(alias = ChironVoixPlugin.MICRO, strings = { Manifest.permission.RECORD_AUDIO })
    }
)
public class ChironVoixPlugin extends Plugin {

    static final String MICRO = "micro";

    private Ecoute ecoute;

    @PluginMethod
    public void disponible(PluginCall appel) {
        sansFermerLApplication(appel, () -> {
            JSObject reponse = new JSObject();
            reponse.put("disponible", SpeechRecognizer.isRecognitionAvailable(getContext()));
            appel.resolve(reponse);
        });
    }

    @PluginMethod
    public void demarrer(PluginCall appel) {
        sansFermerLApplication(appel, () -> {
            if (getPermissionState(MICRO) == PermissionState.GRANTED) ouvrir(appel);
            else requestPermissionForAlias(MICRO, appel, "microRendu");
        });
    }

    @PermissionCallback
    private void microRendu(PluginCall appel) {
        sansFermerLApplication(appel, () -> {
            if (getPermissionState(MICRO) == PermissionState.GRANTED) ouvrir(appel);
            else appel.reject("micro-refuse");
        });
    }

    private synchronized void ouvrir(PluginCall appel) {
        arreterEcoute();
        ecoute = new Ecoute(
            getContext(),
            appel.getString("langue", "fr"),
            new Ecoute.Ecouteur() {
                @Override
                public void transcription(String texte, boolean definitif) {
                    JSObject donnees = new JSObject();
                    donnees.put("texte", texte);
                    donnees.put("definitif", definitif);
                    notifyListeners(definitif ? "final" : "partiel", donnees);
                }

                @Override
                public void echec(String raison) {
                    JSObject donnees = new JSObject();
                    donnees.put("raison", raison);
                    notifyListeners("erreur", donnees);
                }
            }
        );
        ecoute.demarrer();
        appel.resolve();
    }

    @PluginMethod
    public void arreter(PluginCall appel) {
        sansFermerLApplication(appel, () -> {
            arreterEcoute();
            appel.resolve();
        });
    }

    // WHY: Capacitor relance toute exception d'un plugin sur son propre fil, ce qui ferme l'application.
    // Un micro que le téléphone refuse ne doit pas emporter la séance : la page repasse au clavier.
    private void sansFermerLApplication(PluginCall appel, Runnable geste) {
        try {
            geste.run();
        } catch (RuntimeException refus) {
            appel.reject("moteur", refus);
        }
    }

    private synchronized void arreterEcoute() {
        if (ecoute == null) return;
        ecoute.arreter();
        ecoute = null;
    }

    @Override
    protected void handleOnDestroy() {
        arreterEcoute();
        super.handleOnDestroy();
    }
}
