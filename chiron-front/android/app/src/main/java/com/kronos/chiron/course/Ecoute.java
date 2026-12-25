package com.kronos.chiron.course;

import android.Manifest;
import android.content.Context;
import android.content.Intent;
import android.content.pm.PackageManager;
import android.os.Bundle;
import android.os.Handler;
import android.os.Looper;
import android.speech.RecognitionListener;
import android.speech.RecognizerIntent;
import android.speech.SpeechRecognizer;
import androidx.core.content.ContextCompat;
import java.util.ArrayList;
import java.util.Locale;

// WHY: SpeechRecognizer ne fonctionne que depuis le thread principal, et le service qui l'ouvre doit
// porter foregroundServiceType="microphone" — sans ce type Android 12+ coupe le micro dès que l'écran
// se verrouille, ce qui est précisément le moment où on en a besoin.
public final class Ecoute {

    public interface Ecouteur {
        void transcription(String texte, boolean definitif);

        void echec(String raison);
    }

    private static final long DUREE_MAX_MS = 9000;
    private static final String MOTEUR_REFUSE = "moteur";

    private final Context context;
    private final Ecouteur ecouteur;
    private final Handler principal = new Handler(Looper.getMainLooper());
    private final Runnable finDEcoute = this::terminer;
    private final String langue;

    private SpeechRecognizer moteur;
    private volatile boolean active = false;
    private String dernierTexte = "";

    public Ecoute(Context context, String langue, Ecouteur ecouteur) {
        this.context = context;
        this.langue = langue;
        this.ecouteur = ecouteur;
    }

    public boolean moteurPresent() {
        return SpeechRecognizer.isRecognitionAvailable(context);
    }

    public boolean disponible() {
        return (
            moteurPresent() &&
            ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) ==
            PackageManager.PERMISSION_GRANTED
        );
    }

    public String raisonIndisponible() {
        if (
            ContextCompat.checkSelfPermission(context, Manifest.permission.RECORD_AUDIO) !=
            PackageManager.PERMISSION_GRANTED
        ) {
            return "permission";
        }
        if (!SpeechRecognizer.isRecognitionAvailable(context)) return "moteur";
        return "";
    }

    public boolean active() {
        return active;
    }

    public void demarrer() {
        principal.post(this::ouvrir);
    }

    public void cloturer() {
        principal.post(finDEcoute);
    }

    // WHY: Capacitor appelle ses plugins depuis un autre fil que celui du moteur vocal. Un arrêt posé
    // là pendant une ouverture peut retirer le moteur sous les pieds du fil principal, et l'exception
    // ferme alors l'application. Tout ce qui touche au moteur passe donc par le fil principal.
    public void arreter() {
        principal.post(this::liberer);
    }

    // WHY: certains téléphones refusent la liaison au service vocal par une SecurityException. Levée
    // sur le fil principal, elle ferme l'application : elle est rendue à l'écran comme un micro absent.
    private void ouvrir() {
        if (active) return;
        if (!disponible()) {
            ecouteur.echec(raisonIndisponible());
            return;
        }
        dernierTexte = "";
        active = true;
        try {
            moteur = SpeechRecognizer.createSpeechRecognizer(context);
            moteur.setRecognitionListener(new Auditeur(moteur));
            moteur.startListening(intention());
        } catch (RuntimeException refus) {
            liberer();
            ecouteur.echec(MOTEUR_REFUSE);
            return;
        }
        principal.postDelayed(finDEcoute, DUREE_MAX_MS);
    }

    private void terminer() {
        if (!active || moteur == null) return;
        try {
            moteur.stopListening();
        } catch (RuntimeException refus) {
            liberer();
            ecouteur.echec(MOTEUR_REFUSE);
        }
    }

    // WHY: destroy() appelé depuis onResults ou onError s'exécute dans la pile du moteur
    // lui-même, ce qui le fait planter sur plusieurs implémentations. La destruction est donc
    // toujours reportée au tour de boucle suivant.
    private void liberer() {
        active = false;
        principal.removeCallbacks(finDEcoute);
        final SpeechRecognizer mourant = moteur;
        moteur = null;
        if (mourant == null) return;
        principal.post(() -> {
            try {
                mourant.cancel();
                mourant.destroy();
            } catch (RuntimeException ignore) {}
        });
    }

    private Intent intention() {
        Intent intention = new Intent(RecognizerIntent.ACTION_RECOGNIZE_SPEECH);
        intention.putExtra(
            RecognizerIntent.EXTRA_LANGUAGE_MODEL,
            RecognizerIntent.LANGUAGE_MODEL_FREE_FORM
        );
        intention.putExtra(RecognizerIntent.EXTRA_LANGUAGE, locale());
        intention.putExtra(RecognizerIntent.EXTRA_PARTIAL_RESULTS, true);
        intention.putExtra(RecognizerIntent.EXTRA_MAX_RESULTS, 3);
        intention.putExtra(RecognizerIntent.EXTRA_CALLING_PACKAGE, context.getPackageName());
        return intention;
    }

    private String locale() {
        return "en".equals(langue) ? Locale.US.toLanguageTag() : Locale.FRANCE.toLanguageTag();
    }

    private String premier(Bundle resultats) {
        ArrayList<String> mots = resultats == null
            ? null
            : resultats.getStringArrayList(SpeechRecognizer.RESULTS_RECOGNITION);
        return mots == null || mots.isEmpty() ? "" : mots.get(0);
    }

    private final class Auditeur implements RecognitionListener {

        private final SpeechRecognizer ecoute;

        Auditeur(SpeechRecognizer ecoute) {
            this.ecoute = ecoute;
        }

        private boolean perime() {
            return ecoute != moteur;
        }

        @Override
        public void onError(int erreur) {
            if (perime()) return;
            String entendu = dernierTexte;
            liberer();
            if (entendu.isEmpty()) ecouteur.echec("erreur-" + erreur);
            else ecouteur.transcription(entendu, true);
        }

        @Override
        public void onResults(Bundle resultats) {
            if (perime()) return;
            String texte = premier(resultats);
            String entendu = texte.isEmpty() ? dernierTexte : texte;
            liberer();
            ecouteur.transcription(entendu, true);
        }

        @Override
        public void onPartialResults(Bundle resultats) {
            if (perime()) return;
            String texte = premier(resultats);
            if (texte.isEmpty()) return;
            dernierTexte = texte;
            ecouteur.transcription(texte, false);
        }

        @Override
        public void onReadyForSpeech(Bundle params) {}

        @Override
        public void onBeginningOfSpeech() {}

        @Override
        public void onRmsChanged(float rms) {}

        @Override
        public void onBufferReceived(byte[] buffer) {}

        @Override
        public void onEndOfSpeech() {}

        @Override
        public void onEvent(int type, Bundle params) {}
    }
}
