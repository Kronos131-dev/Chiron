package com.kronos.chiron;

import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import androidx.core.splashscreen.SplashScreen;
import com.getcapacitor.BridgeActivity;
import com.kronos.chiron.coquille.BoiteNoire;
import com.kronos.chiron.coquille.ChironCoquillePlugin;
import com.kronos.chiron.coquille.ReveilDeLaPage;
import com.kronos.chiron.connexion.ChironConnexionPlugin;
import com.kronos.chiron.course.ChironCoursePlugin;
import com.kronos.chiron.maj.ChironMajPlugin;
import com.kronos.chiron.repos.ChironReposPlugin;
import com.kronos.chiron.voix.ChironVoixPlugin;

public class MainActivity extends BridgeActivity {

    private static final String ICONE_OLYMPUS = "com.kronos.chiron.Olympus";
    private static final Uri ENTREE_OLYMPUS = Uri.parse("chiron://nutrition");

    @Override
    public void onCreate(Bundle savedInstanceState) {
        BoiteNoire.armer(this);
        ChironCoquillePlugin.lancer();
        SplashScreen.installSplashScreen(this).setKeepOnScreenCondition(
            ChironCoquillePlugin::seFaitAttendre
        );
        dirigerVersOlympus(getIntent());
        registerPlugin(ChironConnexionPlugin.class);
        registerPlugin(ChironCoursePlugin.class);
        registerPlugin(ChironVoixPlugin.class);
        registerPlugin(ChironReposPlugin.class);
        registerPlugin(ChironCoquillePlugin.class);
        registerPlugin(ChironMajPlugin.class);
        bridgeBuilder.addWebViewListener(new ReveilDeLaPage(this));
        super.onCreate(savedInstanceState);
    }

    @Override
    protected void onNewIntent(Intent intent) {
        dirigerVersOlympus(intent);
        super.onNewIntent(intent);
    }

    // WHY: les deux icônes ouvrent la même activité. Seul le nom du composant lancé les distingue, et
    // Capacitor ne transmet à la page qu'une intention VIEW portant une adresse.
    private static void dirigerVersOlympus(Intent intent) {
        if (intent == null || intent.getComponent() == null) return;
        if (!ICONE_OLYMPUS.equals(intent.getComponent().getClassName())) return;
        intent.setAction(Intent.ACTION_VIEW);
        intent.setData(ENTREE_OLYMPUS);
    }
}
